// One item on a saved order. The name and price are copied from the menu at the time of the order,
// so later menu changes never alter old orders.
export interface OrderLine {
  name: string;
  quantity: number;
  unitPrice: number; // in rupees
  category?: string; // the item's menu category at the time; missing on older orders
  description?: string; // the item's menu description at the time (for example what is in a combo); missing on older orders
}

// The GST on one order, saved with it. It is copied from the settings of that moment, so changing
// the GST settings later never alters old orders. Orders placed while GST was off have none.
// Amounts are in rupees and may have paise (for example 1.75).
export interface OrderGst {
  percent: number; // the full GST rate, e.g. 5 (CGST and SGST are half each)
  pricesIncludeGst: boolean; // true = the prices already contained the GST; false = it was added on top
  taxableAmount: number; // the amount the GST was worked out on (without the GST itself)
  cgst: number;
  sgst: number;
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
  gst?: OrderGst; // missing when GST was off for this order (and on orders from before GST existed)
  roundOff?: number; // added or taken off to make the total whole rupees; missing when 0 or not needed
  total: number; // what the customer paid, in whole rupees (includes GST)
  billedBy?: string; // email of the login that placed the order; missing on older orders
  voidedAt?: string; // set when the order is cancelled (ISO timestamp); missing for a normal order
  voidReason?: string; // why it was cancelled (may be empty)
  voidedBy?: string; // email of the login that cancelled it; missing on older voids
}

// True when the order has been cancelled. Voided orders stay on record but are not counted.
export function isVoided(order: Order): boolean {
  return Boolean(order.voidedAt);
}

// An order that is ready to be saved. The storage adds the id and the order number.
export type NewOrder = Omit<Order, 'id' | 'orderNumber'>;
