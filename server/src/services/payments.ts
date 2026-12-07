import crypto from 'crypto';
import prisma from '../db';
import { Prisma } from '@prisma/client';

export class PaymentError extends Error {
  constructor(public code: number, message: string) { super(message); }
}
export function testKeys() {
  const key = process.env.RAZORPAY_KEY_ID;
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!key?.startsWith('rzp_test_') || !secret) throw new PaymentError(503, 'Test checkout is unavailable.');
  return { key, secret };
}
export function signature(body: Buffer | string, received: unknown, secret: string) {
  if (typeof received !== 'string' || !/^[a-f0-9]{64}$/.test(received)) return false;
  return crypto.timingSafeEqual(crypto.createHmac('sha256', secret).update(body).digest(), Buffer.from(received, 'hex'));
}
async function gateway(path: string, body?: object, headers = {}) {
  const { key, secret } = testKeys();
  const result = await fetch('https://api.razorpay.com/v1/' + path, {
    method: body ? 'POST' : 'GET', signal: AbortSignal.timeout(12000),
    headers: { Authorization: 'Basic ' + Buffer.from(key + ':' + secret).toString('base64'), 'Content-Type': 'application/json', ...headers },
    body: body && JSON.stringify(body)
  });
  if (!result.ok) throw new PaymentError(502, 'Razorpay could not confirm the operation. Retry to reconcile.');
  return result.json();
}
function setting(name: string, fallback: number, max: number) {
  const value = Number(process.env[name] ?? fallback);
  if (!Number.isInteger(value) || value < 1 || value > max) throw new PaymentError(503, 'Invalid checkout configuration.');
  return value;
}
export function quote(price: number) {
  const advancePercent = setting('BOOKING_ADVANCE_PERCENT', 10, 99);
  const totalPaise = Math.round(price * 100);
  const advancePaise = Math.round(totalPaise * advancePercent / 100);
  return { totalPaise, advancePaise, balancePaise: totalPaise - advancePaise, advancePercent };
}
export const handoverReady = { status: 'PICKED_UP', quality_verified: true, hero_task_events: { some: { action: 'BUYER_INSPECTED' } } };
export const availableItem = { status: 'APPROVED', delivery_tasks: { none: {
  task_type: { in: ['DROP', 'MATCHED_EXCHANGE'] }, status: { not: 'CANCELLED' }
} } };
export async function reserve(userId: string, productId: string, collegeId: string, notes: string) {
  await expire();
  const key = JSON.stringify([userId, productId, collegeId]);
  return prisma.$transaction(async tx => {
    const existing = await tx.paymentPlan.findUnique({ where: { buyerProductCampusKey: key } });
    if (existing) {
      if (existing.status !== 'RESERVED') throw new PaymentError(409, 'You already booked this product. Open your profile to view it.');
      return existing;
    }
    const item = await tx.sellRequest.findFirst({ where: { ...availableItem, product_id: productId, college_id: collegeId,
      college: { is_active: true }, product: { is_active: true }, user_id: { not: userId } }, include: { product: true }, orderBy: [{ created_at: 'asc' }, { id: 'asc' }] });
    if (!item) throw new PaymentError(409, 'No item is available at this campus.');
    const amounts = quote(item.admin_sell_price ?? item.product.sell_price);
    if (amounts.advancePaise < 100 || amounts.balancePaise < 100 || amounts.totalPaise > 2147483647) throw new PaymentError(422, 'Price is outside checkout limits.');
    const claimed = await tx.sellRequest.updateMany({ where: { id: item.id, ...availableItem }, data: { status: 'RESERVED' } });
    if (!claimed.count) throw new PaymentError(409, 'Inventory changed. Retry booking.');
    const waiting = await tx.buyRequest.findFirst({ where: { product_id: productId, college_id: collegeId, user_id: userId, status: { in: ['WAITLISTED','AVAILABLE_TO_BOOK','PENDING'] }, matched_sell_request_id: null }, orderBy: { created_at: 'asc' } });
    const booking = { notes, status: 'AWAITING_ADVANCE', matched_sell_request_id: item.id };
    const buy = waiting ? await tx.buyRequest.update({ where: { id: waiting.id, status: waiting.status }, data: booking }) :
      await tx.buyRequest.create({ data: { product_id: productId, college_id: collegeId, user_id: userId, ...booking } });
    return tx.paymentPlan.create({ data: { ...amounts, inventoryId: item.id, reservationKey: item.id, buyerProductCampusKey: key,
      buyRequestId: buy.id, expiresAt: new Date(Date.now() + setting('BOOKING_RESERVATION_MINUTES', 15, 1440) * 60000) } });
  });
}
type Tx = Prisma.TransactionClient;
export async function release(tx: Tx, id: string, reason: string) {
  const plan = await tx.paymentPlan.findUniqueOrThrow({ where: { id } });
  const changed = await tx.paymentPlan.updateMany({ where: { id, status: { in: reason === 'EXPIRED' ? ['RESERVED'] : ['RESERVED','BOOKED'] } }, data: { status: reason, reservationKey: null, buyerProductCampusKey: null } });
  if (!changed.count) return;
  await tx.buyRequest.update({ where: { id: plan.buyRequestId }, data: { status: reason, matched_sell_request_id: null } });
  await tx.deliveryTask.updateMany({ where: { buy_request_id: plan.buyRequestId }, data: { status: 'CANCELLED' } });
  await tx.sellRequest.updateMany({ where: { id: plan.inventoryId, status: 'RESERVED' }, data: { status: reason === 'INSPECTION_FAILED' || reason === 'UNAVAILABLE' ? 'REJECTED' : 'APPROVED' } });
  const captured = await tx.paymentAttempt.findMany({ where: { checkout: { planId: id }, status: 'captured' } });
  for (const p of captured) await queueRefund(tx, p.paymentId, p.amountPaise, reason);
}
export async function expire() {
  const expired = await prisma.paymentPlan.findMany({ where: { status: 'RESERVED', expiresAt: { lte: new Date() } }, take: 100 });
  for (const p of expired) await prisma.$transaction(async tx => {
    if (await tx.paymentPlan.count({ where: { id: p.id, status: 'RESERVED' } })) await release(tx, p.id, 'EXPIRED');
  });
}
export async function checkout(planId: string, stage: 'BOOKING'|'BALANCE', userId: string) {
  const { key } = testKeys();
  const plan = await prisma.paymentPlan.findFirst({ where: { id: planId, buyRequest: { user_id: userId } } });
  if (!plan) throw new PaymentError(404, 'Booking not found.');
  if (stage === 'BOOKING' ? plan.status !== 'RESERVED' || plan.expiresAt <= new Date() :
      plan.status !== 'BOOKED' || !await prisma.deliveryTask.count({ where: { buy_request_id: plan.buyRequestId, ...handoverReady } }))
    throw new PaymentError(409, 'This payment is unavailable at the current handover stage.');
  const amountPaise = stage === 'BOOKING' ? plan.advancePaise : plan.balancePaise;
  const order = await prisma.checkoutOrder.upsert({ where: { planId_stage: { planId, stage } }, update: {}, create: { planId, stage, amountPaise } });
  let orderId = order.orderId;
  if (!orderId) {
    const previous = await gateway('orders?receipt=' + order.id);
    const remote = previous.items.find((o: any) => o.receipt === order.id) ?? await gateway('orders', { amount: amountPaise, currency: 'INR', receipt: order.id });
    if (remote.amount !== amountPaise || remote.currency !== 'INR' || remote.receipt !== order.id) throw new PaymentError(502, 'Gateway order mismatch.');
    await prisma.checkoutOrder.updateMany({ where: { id: order.id, orderId: null }, data: { orderId: remote.id } });
    orderId = (await prisma.checkoutOrder.findUniqueOrThrow({ where: { id: order.id } })).orderId;
  }
  return { key, order_id: orderId, amount: amountPaise, currency: 'INR', planId };
}
async function queueRefund(tx: Tx, paymentId: string, amountPaise: number, reason: string) {
  await tx.paymentRefund.upsert({ where: { paymentId }, update: {}, create: { paymentId, amountPaise, reason } });
}
export async function reconcilePayment(paymentId: string, expectedOrder?: string) {
  if (!/^pay_[a-zA-Z0-9]+$/.test(paymentId)) throw new PaymentError(400, 'Invalid payment ID.');
  const p = await gateway('payments/' + paymentId);
  if (p.id !== paymentId || (expectedOrder && p.order_id !== expectedOrder)) throw new PaymentError(400, 'Payment order mismatch.');
  return prisma.$transaction(async tx => {
    const order = await tx.checkoutOrder.findUnique({ where: { orderId: p.order_id }, include: { plan: { include: { buyRequest: true } } } });
    if (!order) return;
    const plan = order.plan;
    if (p.amount !== order.amountPaise || p.currency !== plan.currency) throw new PaymentError(409, 'Payment amount mismatch.');
    const old = await tx.paymentAttempt.findUnique({ where: { paymentId } });
    if (old?.acceptedCheckoutId || old?.status === 'captured') return;
    await tx.paymentAttempt.upsert({ where: { paymentId }, update: { status: p.status }, create: { paymentId, checkoutId: order.id, amountPaise: p.amount, currency: p.currency, status: p.status } });
    if (p.status !== 'captured' || p.captured !== true) return;
    // Expiry may have returned the unit to inventory before the gateway reported capture.
    if (order.stage === 'BOOKING' && plan.status === 'EXPIRED') {
      const b = plan.buyRequest;
      const key = JSON.stringify([b.user_id, b.product_id, b.college_id]);
      const replacement = await tx.paymentPlan.findUnique({ where: { buyerProductCampusKey: key } });
      if (replacement || await tx.paymentPlan.count({ where: { inventoryId: plan.inventoryId, createdAt: { gt: plan.createdAt }, status: 'PAID' } })) return queueRefund(tx, paymentId, p.amount, 'UNFULFILLABLE');
      const reclaimed = await tx.sellRequest.updateMany({ where: { ...availableItem, id: plan.inventoryId,
        college: { is_active: true }, product: { is_active: true } }, data: { status: 'RESERVED' } });
      if (!reclaimed.count) return queueRefund(tx, paymentId, p.amount, 'UNFULFILLABLE');
      await tx.buyRequest.update({ where: { id: b.id }, data: { matched_sell_request_id: plan.inventoryId } });
      await tx.paymentPlan.update({ where: { id: plan.id }, data: { status: 'RESERVED', reservationKey: plan.inventoryId, buyerProductCampusKey: key } });
    }
    const booking = order.stage === 'BOOKING';
    const advanced = await tx.paymentPlan.updateMany({ where: { id: plan.id, status: booking ? 'RESERVED' : 'BOOKED',
      ...(booking ? { buyRequest: { matched_sell_request_id: plan.inventoryId } } : { buyRequest: { delivery_tasks: { some: handoverReady } } }) },
      data: { status: booking ? 'BOOKED' : 'PAID' } });
    if (!advanced.count) return queueRefund(tx, paymentId, p.amount, 'UNFULFILLABLE');
    await tx.paymentAttempt.update({ where: { paymentId }, data: { acceptedCheckoutId: order.id } });
    if (booking) {
      const b = plan.buyRequest;
      const item = await tx.sellRequest.findFirst({ where: { id: plan.inventoryId, status: 'RESERVED' } });
      if (!item) return release(tx, plan.id, 'UNAVAILABLE');
      const application = await tx.campusHeroApplication.findFirst({ where: { college_id: b.college_id, status: 'APPROVED' } });
      const heroId = application?.user_id ?? (await tx.user.findFirst({ where: { college_id: b.college_id, role: 'CAMPUS_HERO' } }))?.id;
      await tx.buyRequest.update({ where: { id: b.id }, data: { status: 'APPROVED', auto_matched: true } });
      const task = await tx.deliveryTask.create({ data: { task_type: 'DROP', buy_request_id: b.id, sell_request_id: item.id, product_id: b.product_id, college_id: b.college_id, assigned_hero_id: heroId } });
      if (heroId) await tx.message.create({ data: { sender_id: heroId, receiver_id: b.user_id, task_id: task.id,
        buy_request_id: b.id, content: 'Your booking is confirmed. We will coordinate inspection and handover here.' } });
    }
  });
}
export async function syncOrder(orderId: string) {
  const payments = await gateway('orders/' + encodeURIComponent(orderId) + '/payments');
  for (const payment of payments.items) await reconcilePayment(payment.id, orderId);
}
export async function syncRefund(paymentId: string) {
  const row = await prisma.paymentRefund.findUniqueOrThrow({ where: { paymentId } });
  if (row.status === 'processed') return;
  const endpoint = 'payments/' + encodeURIComponent(paymentId) + '/refund';
  const remote = row.refundId ? await gateway('refunds/' + encodeURIComponent(row.refundId)) :
    await gateway(endpoint, { amount: row.amountPaise, receipt: row.id }, { 'X-Refund-Idempotency': row.id });
  if (remote.payment_id !== paymentId || remote.amount !== row.amountPaise) throw new PaymentError(409, 'Refund mismatch.');
  await prisma.paymentRefund.updateMany({ where: { paymentId, status: { not: 'processed' } }, data: { refundId: remote.id, status: remote.status } });
}
