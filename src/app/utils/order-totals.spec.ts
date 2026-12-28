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

describe('calculateTotals', () => {
  it('returns zero for an empty cart, even when the order type has a charge', () => {
    const totals = calculateTotals([], 5);
    expect(totals).toEqual({ subtotal: 0, extraCharge: 0, total: 0 });
  });

  it('adds up price times quantity when the order type has no charge', () => {
    const lines = [makeLine(50, 2), makeLine(35, 1)];
    const totals = calculateTotals(lines, 0);
    expect(totals).toEqual({ subtotal: 135, extraCharge: 0, total: 135 });
  });

  it('adds the order type charge once', () => {
    const lines = [makeLine(50, 2), makeLine(35, 1)];
    const totals = calculateTotals(lines, 5);
    expect(totals).toEqual({ subtotal: 135, extraCharge: 5, total: 140 });
  });

  it('uses whatever charge it is given', () => {
    const totals = calculateTotals([makeLine(100, 1)], 12);
    expect(totals.extraCharge).toBe(12);
    expect(totals.total).toBe(112);
  });
});
