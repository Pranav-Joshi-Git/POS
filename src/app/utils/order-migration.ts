import { Order } from '../models/order.model';

// An order as it may be stored. Orders saved by the first version of the app had fixed
// "dine-in"/"takeaway" and "cash"/"upi" values, no names, and a "takeawayCharge".
export interface SavedOrder extends Omit<
  Order,
  'orderTypeName' | 'paymentModeName' | 'extraCharge'
> {
  orderTypeName?: string;
  paymentModeName?: string;
  extraCharge?: number;
  takeawayCharge?: number;
}

// The names the first version of the app used for its fixed choices.
const OLD_NAMES: Record<string, string> = {
  'dine-in': 'Dine-In',
  takeaway: 'Takeaway',
  cash: 'Cash',
  upi: 'UPI',
};

// Turns a stored order into the current shape, so old orders keep working.
export function normalizeOrder(saved: SavedOrder): Order {
  const { takeawayCharge, ...order } = saved;

  return {
    ...order,
    orderTypeName: saved.orderTypeName ?? OLD_NAMES[saved.orderType] ?? saved.orderType,
    paymentModeName: saved.paymentModeName ?? OLD_NAMES[saved.paymentMode] ?? saved.paymentMode,
    extraCharge: saved.extraCharge ?? takeawayCharge ?? 0,
  };
}
