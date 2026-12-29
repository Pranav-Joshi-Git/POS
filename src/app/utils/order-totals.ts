import { CartLine, OrderTotals } from '../models/cart.model';
import { OrderTypeOption } from '../models/settings.model';
import { AmountSettings, calculateAmounts } from './order-amounts';

// Works out subtotal, extra charge, GST and total for the cart.
// The order type decides the extra charge (for example the takeaway charge). It comes from Settings,
// so it is passed in and not fixed here. The GST settings are passed in too, so GST can be switched
// on and off without changing code. With no order type picked, there is no extra charge.
export function calculateTotals(
  lines: CartLine[],
  orderType: Pick<OrderTypeOption, 'charge'> | null,
  amountSettings: AmountSettings,
): OrderTotals {
  if (lines.length === 0) {
    return { subtotal: 0, extraCharge: 0, gst: null, roundOff: 0, total: 0 };
  }

  let subtotal = 0;
  for (const line of lines) {
    subtotal += line.item.price * line.quantity;
  }

  const extraCharge = orderType?.charge ?? 0;

  const amounts = calculateAmounts(subtotal, extraCharge, amountSettings);
  return {
    subtotal,
    extraCharge,
    gst: amounts.gst,
    roundOff: amounts.roundOff,
    total: amounts.total,
  };
}
