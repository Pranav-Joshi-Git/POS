import { ShareSlice } from '../models/report.model';

// The most coloured slices a chart has. Everything after that is grouped as "Other".
export const MAX_COLOURED_SLICES = 5;

// A choice that exists now (a menu category, a payment mode or an order type).
export interface KnownChoice {
  key: string;
  label: string;
}

// How much was sold under one key.
export interface SoldAmount {
  key: string;
  amount: number;
}

// Makes the slices of a ring chart. A choice keeps its colour by its place in the list of known
// choices, so colours do not change when the days change. Choices past the first few, and amounts
// under keys that are no longer known, are grouped as a grey "Other". Slices with no sales are left out.
export function buildShareSlices(known: KnownChoice[], sold: SoldAmount[]): ShareSlice[] {
  const colouredChoices = known.slice(0, MAX_COLOURED_SLICES);

  const slices: ShareSlice[] = colouredChoices.map((choice, index) => {
    const match = sold.find((item) => item.key === choice.key);
    return { label: choice.label, amount: match ? match.amount : 0, colourSlot: index + 1 };
  });

  const soldTotal = sold.reduce((sum, item) => sum + item.amount, 0);
  const colouredTotal = slices.reduce((sum, slice) => sum + slice.amount, 0);
  const otherAmount = soldTotal - colouredTotal;
  if (otherAmount > 0) {
    slices.push({ label: 'Other', amount: otherAmount, colourSlot: 0 });
  }

  return slices.filter((slice) => slice.amount > 0);
}
