import { MenuItem } from './menu-item.model';
import { OrderGst } from './order.model';

// One row in the cart: an item and how many of it.
export interface CartLine {
  item: MenuItem;
  quantity: number;
}

// The amounts shown at the bottom of the cart and printed on the bill.
export interface OrderTotals {
  subtotal: number;
  extraCharge: number; // the charge of the order type, e.g. the takeaway charge
  gst: OrderGst | null; // null when GST is off (or the cart is empty)
  roundOff: number; // makes the total whole rupees; 0 when nothing needed rounding
  total: number; // what the customer pays, in whole rupees (includes GST)
}
