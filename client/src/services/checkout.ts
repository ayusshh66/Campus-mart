import { request } from './api';

interface Order { planId: string; key: string; order_id: string; currency: string; amount: number }
type Result = Record<'razorpay_payment_id'|'razorpay_order_id'|'razorpay_signature', string>;
type Checkout = new (options: Order & { name: string; handler: (result: Result) => void; modal: { ondismiss: () => void } }) => { open(): void };
let loading: Promise<Checkout> | undefined;
function load() {
  if (!loading) loading = new Promise<Checkout>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve((window as unknown as Window & { Razorpay: Checkout }).Razorpay);
    script.onerror = () => { loading = undefined; reject(new Error('Checkout could not load. Check your connection and retry.')); };
    document.head.appendChild(script);
  });
  return loading;
}
export async function pay(endpoint: string, body: object = {}) {
  const Razorpay = await load();
  const { data } = await request<{data: Order}>('/payments/' + endpoint, { method: 'POST', body: JSON.stringify(body) });
  return new Promise<string>((resolve, reject) => {
    new Razorpay({ ...data, name: 'KampusMart', modal: { ondismiss: () => resolve('Checkout closed. Check payment status in your profile.') },
      handler: result => {
        request<{data: {status: string}}>('/payments/' + data.planId + '/verify', { method: 'POST', body: JSON.stringify(result) })
          .then(({ data }) => resolve(data.status === 'BOOKED' ? 'Booking confirmed.' : data.status === 'PAID' ? 'Balance paid.' : 'Payment status: ' + data.status))
          .catch(() => reject(new Error('Check your profile for payment confirmation before retrying.')));
      }
    }).open();
  });
}
export const rupees = (paise: number) => (paise / 100).toLocaleString('en-IN', { style: 'currency', currency: 'INR' });
