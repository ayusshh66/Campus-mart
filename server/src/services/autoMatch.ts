import prisma from '../db';

/**
 * Auto-Match & Auto-Accept Engine for CampusMart
 * Evaluates admin-configured rules per product:
 * 1. Condition check (e.g. "Like New", "Good")
 * 2. Mandatory photos check
 * 3. Campus inventory quota check (e.g. up to 10 calculators per campus)
 * 4. Waiting buyer auto-match (FIFO)
 * 5. Automatic assignment to Campus Hero with operational messages
 */

export async function processAutoMatchForSellRequest(sellRequestId: string) {
  try {
    const sellRequest = await prisma.sellRequest.findUnique({
      where: { id: sellRequestId },
      include: {
        product: true,
        college: true,
        user: true,
      },
    });

    if (!sellRequest || sellRequest.status !== 'PENDING') {
      return null;
    }

    const product = sellRequest.product;
    if (!product.auto_match_enabled) {
      return null;
    }

    // 1. Condition check
    // 1. Per-question answer eligibility check.
    //
    // An auto-approved sell request must have an eligible
    // answer for EVERY configured quality question.
    //
    // Missing, unknown or unapproved answers always result
    // in manual review (request remains PENDING).

    if (!product.is_buying_enabled) {
      return null;
    }

    type QualityQuestion = {
      id: string;
      question: string;
      options: Array<{
        label: string;
        deduction: number;
      }>;
    };

    let questions: QualityQuestion[] = [];

    let approvedAnswers: Record<string, string[]> = {};

    let studentAnswers: Record<string, unknown> = {};

    try {
      questions = JSON.parse(
        product.quality_questions || '[]'
      );

      approvedAnswers = JSON.parse(
        product.auto_accept_answers || '{}'
      );

      studentAnswers = JSON.parse(
        sellRequest.quality_answers || '{}'
      );
    } catch {
      // Invalid saved configuration.
      // Never approve automatically.
      return null;
    }

    if (
      !Array.isArray(questions) ||
      questions.length === 0 ||
      !approvedAnswers ||
      typeof approvedAnswers !== 'object' ||
      Array.isArray(approvedAnswers) ||
      !studentAnswers ||
      typeof studentAnswers !== 'object' ||
      Array.isArray(studentAnswers)
    ) {
      return null;
    }

    for (const question of questions) {
      if (
        !question.id ||
        !Array.isArray(question.options) ||
        question.options.length === 0
      ) {
        return null;
      }

      const answer = studentAnswers[question.id];

      // SellPage usually submits the complete option object.
      // Also support a plain label string.
      const selectedLabel =
        typeof answer === 'string'
          ? answer
          : answer &&
            typeof answer === 'object' &&
            'label' in answer &&
            typeof answer.label === 'string'
            ? answer.label
            : null;

      if (!selectedLabel) {
        return null;
      }

      // Validate against actual catalog question options.
      const matchingOption = question.options.find(
        (option) => option.label === selectedLabel
      );

      if (!matchingOption) {
        return null;
      }

      // Load the admin's approved choices for this question.
      const eligibleLabels =
        approvedAnswers[question.id];

      if (
        !Array.isArray(eligibleLabels) ||
        !eligibleLabels.includes(matchingOption.label)
      ) {
        // An answer was not selected for auto-approval.
        // Leave the sell request PENDING.
        return null;
      }
    }

    // All questionnaire answers qualify.
    // Continue evaluating the existing photo,
    // payout, and inventory requirements.

    // 2. Photos requirement check
    if (product.require_photos_for_auto) {
      let images: string[] = [];
      try {
        images = JSON.parse(sellRequest.images || '[]');
      } catch (e) {
        images = [];
      }
      if (images.length === 0) {
        return null; // At least one photo required
      }
    }


    // 3. Validate payout before auto-approval
    const payout = sellRequest.estimated_price;

    // Must match the pricing rules in sellRequests.ts
    const maxAllowedPrice =
      product.upto_buy_price ??
      Math.round(product.buy_price * 1.25);

    // Reject missing, invalid, or manipulated payouts
    if (
      payout === null ||
      !Number.isFinite(payout) ||
      payout < 50 ||
      !Number.isFinite(maxAllowedPrice) ||
      maxAllowedPrice < 50 ||
      payout > maxAllowedPrice
    ) {
      console.warn(
        `Auto-approval blocked: invalid payout for sell request ${sellRequest.id}`
      );
      return null;
    }

    // Check minimum payout configured by admin
    if (
      product.min_payout_for_auto != null &&
      payout < product.min_payout_for_auto
    ) {
      return null;
    }


    // 4. Max campus inventory check (e.g. up to 10 calculators per campus)
    const currentActiveCount = await prisma.sellRequest.count({
      where: {
        product_id: product.id,
        college_id: sellRequest.college_id,
        status: 'APPROVED',
      },
    });

    if (currentActiveCount >= product.max_campus_inventory) {
      return null; // Campus inventory capacity reached
    }

    // 5. Conditions met! Auto-Approve the sell request
    const updatedSellRequest = await prisma.sellRequest.update({
      where: { id: sellRequest.id },
      data: {
        status: 'APPROVED',
        auto_matched: true,
        admin_buy_price: payout,
        admin_sell_price: product.sell_price,
      },
    });

    // 6. Find an approved Campus Hero for this college
    const heroApp = await prisma.campusHeroApplication.findFirst({
      where: {
        college_id: sellRequest.college_id,
        status: 'APPROVED',
      },
      include: { user: true },
    });

    const heroUser = heroApp?.user || await prisma.user.findFirst({
      where: {
        college_id: sellRequest.college_id,
        role: 'CAMPUS_HERO',
      },
    });

    await notifyWaitingBuyer(product.id, sellRequest.college_id, heroUser?.id);

    {
      // No waiting buyer -> Inventory Pickup Task
      const task = await prisma.deliveryTask.create({
        data: {
          task_type: 'PICKUP',
          sell_request_id: sellRequest.id,
          product_id: product.id,
          college_id: sellRequest.college_id,
          assigned_hero_id: heroUser?.id || null,
          status: 'ASSIGNED',
          pickup_notes: `Auto-approved inventory: Collect ${product.name} from ${sellRequest.user.name} for ${sellRequest.college.code} campus inventory.`,
        },
      });

      if (heroUser) {
        await prisma.message.create({
          data: {
            sender_id: heroUser.id,
            sender_display_name: 'Operations Team — Campus Hero',
            receiver_id: sellRequest.user_id,
            task_id: task.id,
            sell_request_id: sellRequest.id,
            content: `Hello ${sellRequest.user.name}! Your item "${product.name}" has been auto-approved for campus acquisition (Estimated Payout: ₹${payout}). I am your campus hero and will meet you for physical verification and instant payment. What is a convenient time to meet on campus?`,
          },
        });
      }

      return {
        auto_approved: true,
        matched: false,
        task,
        sell_request: updatedSellRequest,
      };
    }
  } catch (error) {
    console.error('Auto-match engine error for sell request:', error);
    return null;
  }
}

export async function notifyWaitingBuyer(productId: string, collegeId: string, senderId?: string) {
  return prisma.$transaction(async tx => {
    const buyer = await tx.buyRequest.findFirst({ where: { product_id: productId, college_id: collegeId,
      status: { in: ['WAITLISTED','PENDING'] }, matched_sell_request_id: null }, orderBy: { created_at: 'asc' } });
    if (!buyer) return null;
    const changed = await tx.buyRequest.updateMany({ where: { id: buyer.id, status: buyer.status }, data: { status: 'AVAILABLE_TO_BOOK' } });
    if (changed.count && senderId) await tx.message.create({ data: { sender_id: senderId, receiver_id: buyer.user_id,
      buy_request_id: buyer.id, content: 'A requested item is available at your campus. Open the listing to book it.' } });
    return buyer.id;
  });
}

/**
 * Runs a full auto-match scan across all pending requests in the system.
 */
export async function runFullAutoMatchCycle() {
  const pendingSellRequests = await prisma.sellRequest.findMany({
    where: { status: 'PENDING' },
    orderBy: { created_at: 'asc' },
  });

  const results = [];
  for (const sr of pendingSellRequests) {
    const res = await processAutoMatchForSellRequest(sr.id);
    if (res) {
      results.push(res);
    }
  }

  return {
    processed_count: results.length,
    matches: results,
  };
}
