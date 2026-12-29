import { Order } from '../models/order.model';

// The amount to print for each item line of the bill, in rupees (one entry per order line).
// - When the menu prices include GST, each line is shown without its GST, so the lines add up to
//   the "Items (before GST)" amount on the bill.
// - Otherwise (GST added on top, or no GST) the lines are simply price times quantity.
export function getBillLineAmounts(order: Order): number[] {
  const lineTotals = order.lines.map((line) => line.quantity * line.unitPrice);
  const gst = order.gst;

  if (gst === undefined || !gst.pricesIncludeGst || lineTotals.length === 0) {
    return lineTotals;
  }

  // Take the GST out of each line, in whole paise.
  const amountsInPaise = lineTotals.map((lineTotal) => {
    return Math.round((lineTotal * 100 * 100) / (100 + gst.percent));
  });

  // Rounding each line can leave the lines a paisa or two away from the real total, so the last
  // line takes the difference and the lines always add up exactly.
  let sumInPaise = 0;
  for (const amount of amountsInPaise) {
    sumInPaise += amount;
  }
  const lastIndex = amountsInPaise.length - 1;
  amountsInPaise[lastIndex] += Math.round(gst.taxableAmount * 100) - sumInPaise;

  return amountsInPaise.map((paise) => paise / 100);
}
