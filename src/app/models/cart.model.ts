import { MenuItem } from './menu-item.model';

// One row in the cart: an item and how many of it.
export interface CartLine {
  item: MenuItem;
  quantity: number;
}

// The amounts shown at the bottom of the cart and printed on the bill.
export interface OrderTotals {
  subtotal: number;
  extraCharge: number; // the charge of the order type, e.g. the takeaway charge
  total: number;
}
