import { CartLine, OrderTotals } from '../models/cart.model';

// Works out subtotal, extra charge and total for the cart.
// The extra charge belongs to the order type (set in Settings), so it is passed in and not fixed here.
export function calculateTotals(lines: CartLine[], orderTypeCharge: number): OrderTotals {
  let subtotal = 0;
  for (const line of lines) {
    subtotal += line.item.price * line.quantity;
  }

  // The charge applies only when there is something in the cart.
  const extraCharge = lines.length > 0 ? orderTypeCharge : 0;

  return { subtotal, extraCharge, total: subtotal + extraCharge };
}
