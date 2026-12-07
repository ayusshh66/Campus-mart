import express, { Request, Response } from 'express';
import prisma from '../db';
import { authenticateToken, requireAuth, AuthRequest } from '../middleware/auth';
import { PaymentError, reserve, checkout, reconcilePayment, release, signature, syncOrder, syncRefund, testKeys, expire } from '../services/payments';

const router = express.Router();
const handle = (fn: (req: AuthRequest) => Promise<unknown>) => async (req: Request, res: Response) => {
  try { res.json({ success: true, data: await fn(req) }); }
  catch (err) { res.status(err instanceof PaymentError ? err.code : 503).json({ success: false,
    message: err instanceof PaymentError ? err.message : 'Payment confirmation is pending. Refresh and retry.' }); }
};
export const webhook = handle(async req => {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret || !Buffer.isBuffer(req.body) || !signature(req.body, req.header('x-razorpay-signature'), secret))
    throw new PaymentError(401, 'Invalid webhook signature.');
  const id = req.header('x-razorpay-event-id');
  if (!id) throw new PaymentError(400, 'Missing event ID.');
  if (await prisma.paymentWebhookEvent.findUnique({ where: { id } })) return;
  const event = JSON.parse(req.body.toString());
  const refund = event.payload?.refund?.entity;
  const payment = event.payload?.payment?.entity;
  if (refund && await prisma.paymentRefund.count({ where: { paymentId: refund.payment_id } })) await syncRefund(refund.payment_id);
  else if (payment && await prisma.checkoutOrder.count({ where: { orderId: payment.order_id || '' } })) await reconcilePayment(payment.id, payment.order_id);
  await prisma.paymentWebhookEvent.upsert({ where: { id }, create: { id, eventType: event.event }, update: {} });
});
router.use(authenticateToken, requireAuth);
router.post('/booking', handle(async req => {
  const { product_id, college_id, notes = '' } = req.body ?? {};
  if (typeof product_id !== 'string' || (college_id != null && typeof college_id !== 'string') || typeof notes !== 'string' || notes.length > 1000)
    throw new PaymentError(400, 'Invalid booking details.');
  testKeys();
  const plan = await reserve(req.user!.id, product_id, college_id || req.user!.college_id, notes);
  return checkout(plan.id, 'BOOKING', req.user!.id);
}));
router.post('/:id/booking', handle(req => checkout(req.params.id, 'BOOKING', req.user!.id)));
router.post('/:id/balance', handle(req => checkout(req.params.id, 'BALANCE', req.user!.id)));
router.post('/:id/verify', handle(async req => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
  if (typeof razorpay_order_id !== 'string') throw new PaymentError(400, 'Missing order ID.');
  const order = await prisma.checkoutOrder.findFirst({ where: { orderId: razorpay_order_id, planId: req.params.id, plan: { buyRequest: { user_id: req.user!.id } } } });
  if (!order || !signature(order.orderId + '|' + razorpay_payment_id, razorpay_signature, testKeys().secret)) throw new PaymentError(403, 'Payment verification failed.');
  await reconcilePayment(razorpay_payment_id, razorpay_order_id);
  const attempt = await prisma.paymentAttempt.findUnique({ where: { paymentId: razorpay_payment_id } });
  if (attempt?.acceptedCheckoutId !== order.id) throw new PaymentError(409, 'Payment has not been accepted. Check your payment history.');
  return prisma.paymentPlan.findUniqueOrThrow({ where: { id: req.params.id }, select: { status: true } });
}));
async function authorized(req: AuthRequest) {
  const plan = await prisma.paymentPlan.findFirst({ where: { id: req.params.id, ...(req.user!.role === 'ADMIN' ? {} : { buyRequest: { user_id: req.user!.id } }) }, include: { orders: { include: { attempts: { include: { refunds: true } } } } } });
  if (!plan) throw new PaymentError(404, 'Booking not found.');
  return plan;
}
router.get('/:id', handle(authorized));
router.post('/:id/reconcile', handle(async req => {
  const plan = await authorized(req);
  for (const order of plan.orders) if (order.orderId) await syncOrder(order.orderId);
  const refunds = await prisma.paymentRefund.findMany({ where: { payment: { checkout: { planId: plan.id } }, status: { not: 'processed' } } });
  for (const refund of refunds) await syncRefund(refund.paymentId);
  return authorized(req);
}));
router.post('/:id/cancel', handle(async req => {
  const plan = await authorized(req);
  const reason = req.body?.reason ?? 'CANCELLED';
  if (!(req.user!.role === 'ADMIN' ? ['CANCELLED','UNAVAILABLE','INSPECTION_FAILED'] : ['CANCELLED']).includes(reason)) throw new PaymentError(403, 'Invalid cancellation reason.');
  if (!['RESERVED','BOOKED'].includes(plan.status)) throw new PaymentError(409, 'Booking cannot be cancelled.');
  await prisma.$transaction(tx => release(tx, plan.id, reason));
  return authorized(req);
}));
let busy = false;
export async function maintainPayments() {
  if (busy) return;
  busy = true;
  try {
    await expire();
    const refunds = await prisma.paymentRefund.findMany({ where: { status: { in: ['REQUESTED','pending'] } } });
    for (const refund of refunds) await syncRefund(refund.paymentId).catch(() => console.error('Refund retry pending', refund.id));
    const orders = await prisma.checkoutOrder.findMany({ where: { orderId: { not: null }, plan: { status: { in: ['RESERVED','BOOKED','EXPIRED','CANCELLED','UNAVAILABLE','INSPECTION_FAILED'] } }, attempts: { none: { status: 'captured' } } } });
    for (const order of orders) await syncOrder(order.orderId!).catch(() => console.error('Order reconciliation pending', order.id));
  } finally { busy = false; }
}
export default router;
