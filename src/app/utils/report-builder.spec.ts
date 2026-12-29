import { Order } from '../models/order.model';
import { buildReport } from './report-builder';

function makeOrder(overrides: Partial<Order> = {}): Order {
  return {
    id: 'x',
    orderNumber: 101,
    isoDate: '2026-12-28',
    createdAt: '2026-12-28T10:00:00.000Z',
    orderType: 'dine-in',
    orderTypeName: 'Dine-In',
    paymentMode: 'cash',
    paymentModeName: 'Cash',
    lines: [{ name: 'Classic CrunchX', quantity: 2, unitPrice: 65 }],
    subtotal: 130,
    extraCharge: 0,
    total: 130,
    ...overrides,
  };
}

describe('buildReport', () => {
  it('gives zeros and one empty day for no orders', () => {
    const report = buildReport([], '2026-12-28', '2026-12-28');

    expect(report.sales).toBe(0);
    expect(report.orderCount).toBe(0);
    expect(report.averageOrderValue).toBe(0);
    expect(report.days).toEqual([{ isoDate: '2026-12-28', sales: 0, orderCount: 0 }]);
  });

  it('adds up sales, order count and the average', () => {
    const orders = [makeOrder(), makeOrder({ total: 70, subtotal: 65 })];
    const report = buildReport(orders, '2026-12-28', '2026-12-28');

    expect(report.sales).toBe(200);
    expect(report.orderCount).toBe(2);
    expect(report.averageOrderValue).toBe(100);
  });

  it('splits sales by payment mode and by order type, using any names', () => {
    const orders = [
      makeOrder({ total: 100 }),
      makeOrder({
        paymentMode: 'upi',
        paymentModeName: 'UPI',
        orderType: 'takeaway',
        orderTypeName: 'Takeaway',
        total: 105,
        extraCharge: 5,
      }),
      makeOrder({
        paymentMode: 'card',
        paymentModeName: 'Card',
        orderType: 'delivery',
        orderTypeName: 'Delivery',
        total: 220,
        extraCharge: 20,
      }),
      makeOrder({ total: 50 }),
    ];
    const report = buildReport(orders, '2026-12-28', '2026-12-28');

    expect(report.paymentSales).toEqual([
      { id: 'card', name: 'Card', amount: 220 },
      { id: 'cash', name: 'Cash', amount: 150 },
      { id: 'upi', name: 'UPI', amount: 105 },
    ]);
    expect(report.orderTypeSales).toEqual([
      { id: 'delivery', name: 'Delivery', amount: 220 },
      { id: 'dine-in', name: 'Dine-In', amount: 150 },
      { id: 'takeaway', name: 'Takeaway', amount: 105 },
    ]);
    expect(report.extraCharges).toBe(25);
  });

  it('adds up the CGST and SGST of the sold orders only', () => {
    const gst = { percent: 5, pricesIncludeGst: false, taxableAmount: 65, cgst: 1.62, sgst: 1.63 };
    const orders = [
      makeOrder({ gst, total: 72 }),
      makeOrder({ gst, total: 72 }),
      makeOrder({ total: 100 }),
      makeOrder({ gst, total: 68, voidedAt: '2026-12-28T11:00:00.000Z' }),
    ];
    const report = buildReport(orders, '2026-12-28', '2026-12-28');

    expect(report.cgst).toBe(3.24);
    expect(report.sgst).toBe(3.26);
  });

  it('keeps the GST totals free of decimal rounding errors', () => {
    const gst = { percent: 5, pricesIncludeGst: false, taxableAmount: 10, cgst: 0.1, sgst: 0.2 };
    const orders = [makeOrder({ gst }), makeOrder({ gst }), makeOrder({ gst })];
    const report = buildReport(orders, '2026-12-28', '2026-12-28');

    expect(report.cgst).toBe(0.3);
    expect(report.sgst).toBe(0.6);
  });

  it('leaves voided orders out of sales and counts them separately by reason', () => {
    const orders = [
      makeOrder({ total: 100 }),
      makeOrder({ total: 60, voidedAt: '2026-12-28T11:00:00.000Z', voidReason: 'Wrong item' }),
      makeOrder({ total: 40, voidedAt: '2026-12-28T11:00:00.000Z', voidReason: 'Wrong item' }),
      makeOrder({ total: 30, voidedAt: '2026-12-28T11:00:00.000Z', voidReason: 'Other: spilled' }),
      makeOrder({ total: 20, voidedAt: '2026-12-28T11:00:00.000Z' }),
    ];
    const report = buildReport(orders, '2026-12-28', '2026-12-28');

    expect(report.sales).toBe(100);
    expect(report.orderCount).toBe(1);
    expect(report.voidedCount).toBe(4);
    expect(report.voidedValue).toBe(150);
    expect(report.voidReasons).toEqual([
      { reason: 'Wrong item', count: 2, value: 100 },
      { reason: 'Other', count: 1, value: 30 },
      { reason: 'No reason', count: 1, value: 20 },
    ]);
  });

  it('fills days with no orders and totals each day', () => {
    const orders = [
      makeOrder({ isoDate: '2026-12-26', total: 100 }),
      makeOrder({ isoDate: '2026-12-28', total: 50 }),
      makeOrder({ isoDate: '2026-12-28', total: 25 }),
    ];
    const report = buildReport(orders, '2026-12-26', '2026-12-28');

    expect(report.days).toEqual([
      { isoDate: '2026-12-26', sales: 100, orderCount: 1 },
      { isoDate: '2026-12-27', sales: 0, orderCount: 0 },
      { isoDate: '2026-12-28', sales: 75, orderCount: 2 },
    ]);
  });

  it('lists the best selling items first, and ignores voided orders', () => {
    const orders = [
      makeOrder({
        lines: [
          { name: 'Classic CrunchX', quantity: 2, unitPrice: 65 },
          { name: 'Salted Fries', quantity: 1, unitPrice: 55 },
        ],
      }),
      makeOrder({ lines: [{ name: 'Salted Fries', quantity: 3, unitPrice: 55 }] }),
      makeOrder({
        lines: [{ name: 'Cold Coffee', quantity: 9, unitPrice: 55 }],
        voidedAt: '2026-12-28T11:00:00.000Z',
      }),
    ];
    const report = buildReport(orders, '2026-12-28', '2026-12-28');

    expect(report.topItems).toEqual([
      { name: 'Salted Fries', quantity: 4, amount: 220 },
      { name: 'Classic CrunchX', quantity: 2, amount: 130 },
    ]);
  });

  it('adds up sales by category, biggest first, and groups missing categories', () => {
    const orders = [
      makeOrder({
        lines: [
          { name: 'Classic CrunchX', quantity: 2, unitPrice: 65, category: 'CrunchX' },
          { name: 'Salted Fries', quantity: 1, unitPrice: 55, category: 'Fries' },
        ],
      }),
      makeOrder({
        lines: [
          { name: 'Peri Peri CrunchX', quantity: 1, unitPrice: 75, category: 'CrunchX' },
          { name: 'Old item', quantity: 1, unitPrice: 20 },
        ],
      }),
    ];
    const report = buildReport(orders, '2026-12-28', '2026-12-28');

    expect(report.categorySales).toEqual([
      { category: 'CrunchX', amount: 205 },
      { category: 'Fries', amount: 55 },
      { category: 'Uncategorised', amount: 20 },
    ]);
  });
});
