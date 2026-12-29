import { OrderGst } from '../models/order.model';
import { Settings } from '../models/settings.model';

// The settings that decide the GST.
export type AmountSettings = Pick<Settings, 'gstEnabled' | 'gstPercent' | 'pricesIncludeGst'>;

// Everything on the bill below the items total, and what the customer pays.
export interface Amounts {
  gst: OrderGst | null; // null when GST is off
  roundOff: number; // added or taken off to make the total whole rupees (can be negative or 0)
  total: number; // what the customer pays, in whole rupees
}

// Works out the GST, round off and total from the items total (subtotal) and the order type
// charge (for example the takeaway charge).
//
// - GST is worked out on the items only. The order type charge (like the takeaway charge) is added
//   after the GST and is never taxed.
// - GST, prices include GST: the item prices already contain the GST, so it is taken out of them to be shown.
// - GST, prices exclude GST: the GST is added on top of the item prices.
// - The GST is split into CGST and SGST (half each).
// All the working is done in paise (whole numbers), so there are no tiny rounding errors, and the
// total is rounded to the nearest rupee.
export function calculateAmounts(
  subtotal: number,
  extraCharge: number,
  settings: AmountSettings,
): Amounts {
  const gstIsOn = settings.gstEnabled && settings.gstPercent > 0;

  if (!gstIsOn) {
    return { gst: null, roundOff: 0, total: subtotal + extraCharge };
  }

  const percent = settings.gstPercent;
  const itemsPaise = toPaise(subtotal);
  const chargePaise = toPaise(extraCharge);

  let taxablePaise: number;
  let gstPaise: number;
  let payablePaise: number;

  if (settings.pricesIncludeGst) {
    // The GST is already inside the item prices, so take it out to find the taxable amount.
    taxablePaise = Math.round((itemsPaise * 100) / (100 + percent));
    gstPaise = itemsPaise - taxablePaise;
    payablePaise = itemsPaise + chargePaise;
  } else {
    // The GST is added on top of the item prices.
    taxablePaise = itemsPaise;
    gstPaise = Math.round((taxablePaise * percent) / 100);
    payablePaise = itemsPaise + gstPaise + chargePaise;
  }

  // CGST and SGST are half each. If the paise do not split evenly, SGST gets the extra paisa.
  const cgstPaise = Math.floor(gstPaise / 2);
  const total = Math.round(payablePaise / 100);

  return {
    gst: {
      percent,
      pricesIncludeGst: settings.pricesIncludeGst,
      taxableAmount: toRupees(taxablePaise),
      cgst: toRupees(cgstPaise),
      sgst: toRupees(gstPaise - cgstPaise),
    },
    roundOff: toRupees(total * 100 - payablePaise),
    total,
  };
}

// Shows a rate without useless zeros: 2.5 -> "2.5", 9 -> "9", 2.50 -> "2.5".
export function formatPercent(percent: number): string {
  return String(Number(percent.toFixed(2)));
}

// Rupees to paise, as a whole number.
function toPaise(rupees: number): number {
  return Math.round(rupees * 100);
}

// Paise to rupees (for example 175 -> 1.75).
function toRupees(paise: number): number {
  return paise / 100;
}
