
import { Router, Response } from 'express';
import prisma from '../db';
import { authenticateToken, requireAuth, AuthRequest } from '../middleware/auth';
import { availableItem, handoverReady } from '../services/payments';

const router = Router();

// POST /api/buy-requests - Submit a request to buy a product
router.post('/', authenticateToken, requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
      return res.status(400).json({
        success: false,
        message: 'A valid request body is required.',
      });
    }

    const { product_id, notes, college_id } = req.body;

    // Validate product ID
    if (typeof product_id !== 'string' || !product_id.trim()) {
      return res.status(400).json({
        success: false,
        message: 'A valid product ID is required.',
      });
    }

    // Validate optional notes before calling .trim()
    if (notes != null && typeof notes !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'Notes must be text.',
      });
    }

    const trimmedNotes = typeof notes === 'string' ? notes.trim() : '';

    if (trimmedNotes.length > 1000) {
      return res.status(400).json({
        success: false,
        message: 'Notes cannot exceed 1000 characters.',
      });
    }

    // Validate optional campus selection
    if (college_id != null && typeof college_id !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'College ID must be a string.',
      });
    }

    const product = await prisma.product.findUnique({
      where: { id: product_id.trim() },
    });

    if (!product || !product.is_active) {
      return res.status(404).json({
        success: false,
        message: 'Product not found or currently inactive.',
      });
    }

    // Keep cross-campus browsing supported
    let targetCollegeId = req.user!.college_id;

    const requestedCollegeId =
      typeof college_id === 'string' ? college_id.trim() : '';

    if (requestedCollegeId) {
      const selectedCollege = await prisma.college.findFirst({
        where: {
          id: requestedCollegeId,
          is_active: true,
        },
        select: { id: true },
      });

      if (!selectedCollege) {
        return res.status(400).json({
          success: false,
          message: 'Selected college is invalid or inactive.',
        });
      }

      targetCollegeId = selectedCollege.id;
    }

    if (await prisma.sellRequest.count({ where: { ...availableItem, user_id: { not: req.user!.id }, product_id: product.id, college_id: targetCollegeId } }))
      return res.status(409).json({ success: false, message: 'This item is available. Book it through checkout.' });

    // User's registered home college remains unchanged
    const buyRequest = await prisma.buyRequest.create({
      data: {
        user_id: req.user!.id,
        college_id: targetCollegeId,
        product_id: product.id,
        status: 'WAITLISTED',
        notes: trimmedNotes || null,
      },
      include: {
        product: true,
        college: true,
      },
    });

    const wasMatched = false;
    const finalStatus = 'WAITLISTED';
    const responseMsg = 'Your request has been added to the campus waitlist.';

    return res.status(201).json({
      success: true,
      message: responseMsg,
      data: {
        id: buyRequest.id,
        product_name: buyRequest.product.name,
        price: buyRequest.product.sell_price,
        college_name: buyRequest.college.name,
        status: finalStatus,
        auto_matched: wasMatched,
        created_at: buyRequest.created_at,
      },
    });
  } catch (error) {
    console.error('Failed to submit buy request:', error);

    return res.status(500).json({
      success: false,
      message: 'Failed to submit buy request.',
    });
  }
});

// GET /api/buy-requests/my - Get the logged-in user's buy requests
router.get('/my', authenticateToken, requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const requests = await prisma.buyRequest.findMany({
      where: { user_id: req.user!.id },
      include: {
        paymentPlan: { include: { orders: { include: { attempts: { include: { refunds: true } } } } } },
        delivery_tasks: { where: handoverReady, select: { id: true } },
        product: true,
        college: true,
      },
      orderBy: { created_at: 'desc' },
    });

    const formatted = requests.map((item) => ({
      id: item.id,
      product_id: item.product_id,
      product_name: item.product.name,
      product_image: item.product.image_url,
      auto_matched: item.auto_matched,
      selling_price: item.paymentPlan ? item.paymentPlan.totalPaise / 100 : item.product.sell_price,
      paymentPlan: item.paymentPlan,
      balanceReady: item.paymentPlan?.status === 'BOOKED' && item.delivery_tasks.length > 0,
      college_code: item.college.code,
      college_name: item.college.name,
      status: item.status,
      notes: item.notes,
      created_at: item.created_at,
      updated_at: item.updated_at,
    }));

    return res.json({
      success: true,
      data: formatted,
    });
  } catch (error) {
    console.error('Failed to fetch buy requests:', error);

    return res.status(500).json({
      success: false,
      message: 'Failed to fetch your buy requests.',
    });
  }
});

export default router;
