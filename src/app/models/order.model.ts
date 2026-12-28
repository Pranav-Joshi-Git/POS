// One item on a saved order. The name and price are copied from the menu at the time of the order,
// so later menu changes never alter old orders.
export interface OrderLine {
  name: string;
  quantity: number;
  unitPrice: number; // in rupees
  category?: string; // the item's menu category at the time; missing on older orders
}

// A completed order (also the invoice: one record, one number).
export interface Order {
  id: string; // unique, e.g. "20261228-101" (date + order number)
  orderNumber: number; // the short number called out at the counter, e.g. 101
  isoDate: string; // the day of the order in IST, e.g. "2026-12-28"
  createdAt: string; // exact time as an ISO timestamp
  orderType: string; // id of the order type, e.g. "takeaway"
  orderTypeName: string; // its name when the order was placed, e.g. "Takeaway"
  paymentMode: string; // id of the payment mode, e.g. "upi"
  paymentModeName: string; // its name when the order was placed, e.g. "UPI"
  lines: OrderLine[];
  subtotal: number;
  extraCharge: number; // the order type's charge when the order was placed
  total: number;
  voidedAt?: string; // set when the order is cancelled (ISO timestamp); missing for a normal order
  voidReason?: string; // why it was cancelled (may be empty)
}

// True when the order has been cancelled. Voided orders stay on record but are not counted.
export function isVoided(order: Order): boolean {
  return Boolean(order.voidedAt);
}

// An order that is ready to be saved. The storage adds the id and the order number.
export type NewOrder = Omit<Order, 'id' | 'orderNumber'>;
