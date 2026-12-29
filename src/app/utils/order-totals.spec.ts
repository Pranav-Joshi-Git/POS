import { DEFAULT_SETTINGS } from '../data/default-settings';
import { MenuItem } from '../models/menu-item.model';
import { CartLine } from '../models/cart.model';
import { calculateTotals } from './order-totals';

function makeLine(price: number, quantity: number): CartLine {
  const item: MenuItem = {
    id: `item-${price}`,
    category: 'Test',
    name: 'Test item',
    description: '',
    price,
    available: true,
  };
  return { item, quantity };
}

// An order type with this charge.
function orderTypeWithCharge(charge: number) {
  return { charge };
}

// The default settings have GST switched off.
const NO_EXTRAS = DEFAULT_SETTINGS;

describe('calculateTotals', () => {
  it('returns zero for an empty cart, even when the order type has a charge', () => {
    const totals = calculateTotals([], orderTypeWithCharge(5), NO_EXTRAS);
    expect(totals).toEqual({
      subtotal: 0,
      extraCharge: 0,
      gst: null,
      roundOff: 0,
      total: 0,
    });
  });

  it('adds up price times quantity when the order type has no charge', () => {
    const lines = [makeLine(50, 2), makeLine(35, 1)];
    const totals = calculateTotals(lines, orderTypeWithCharge(0), NO_EXTRAS);
    expect(totals).toEqual({
      subtotal: 135,
      extraCharge: 0,
      gst: null,
      roundOff: 0,
      total: 135,
    });
  });

  it('adds the order type charge once', () => {
    const lines = [makeLine(50, 2), makeLine(35, 1)];
    const totals = calculateTotals(lines, orderTypeWithCharge(5), NO_EXTRAS);
    expect(totals.subtotal).toBe(135);
    expect(totals.extraCharge).toBe(5);
    expect(totals.total).toBe(140);
  });

  it('uses whatever charge it is given', () => {
    const totals = calculateTotals([makeLine(100, 1)], orderTypeWithCharge(12), NO_EXTRAS);
    expect(totals.extraCharge).toBe(12);
    expect(totals.total).toBe(112);
  });

  it('works with no order type picked: no extra charge', () => {
    const totals = calculateTotals([makeLine(100, 1)], null, NO_EXTRAS);
    expect(totals.extraCharge).toBe(0);
    expect(totals.total).toBe(100);
  });

  it('adds GST on top when the prices do not include it', () => {
    const settings = {
      ...DEFAULT_SETTINGS,
      gstEnabled: true,
      gstPercent: 5,
      pricesIncludeGst: false,
    };
    const totals = calculateTotals([makeLine(100, 1)], orderTypeWithCharge(0), settings);

    expect(totals.subtotal).toBe(100);
    expect(totals.gst?.cgst).toBe(2.5);
    expect(totals.gst?.sgst).toBe(2.5);
    expect(totals.total).toBe(105);
  });

  it('keeps the total when the prices already include GST', () => {
    const settings = {
      ...DEFAULT_SETTINGS,
      gstEnabled: true,
      gstPercent: 5,
      pricesIncludeGst: true,
    };
    const totals = calculateTotals([makeLine(105, 1)], orderTypeWithCharge(0), settings);

    expect(totals.total).toBe(105);
    expect(totals.gst?.taxableAmount).toBe(100);
    expect(totals.gst?.cgst).toBe(2.5);
    expect(totals.gst?.sgst).toBe(2.5);
  });
});
