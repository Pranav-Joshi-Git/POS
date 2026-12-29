import { Order } from '../models/order.model';
import { buildOrdersCsv } from './orders-csv';

function makeOrder(overrides: Partial<Order> = {}): Order {
  return {
    id: '20261228-101',
    orderNumber: 101,
    isoDate: '2026-12-28',
    createdAt: '2026-12-28T08:44:00.000Z',
    orderType: 'takeaway',
    orderTypeName: 'Takeaway',
    paymentMode: 'upi',
    paymentModeName: 'UPI',
    lines: [
      { name: 'Classic CrunchX', quantity: 2, unitPrice: 65 },
      { name: 'Masala Chaas', quantity: 1, unitPrice: 35 },
    ],
    subtotal: 165,
    extraCharge: 5,
    total: 170,
    ...overrides,
  };
}

describe('buildOrdersCsv', () => {
  it('has a heading row and one row per order', () => {
    const lines = buildOrdersCsv([makeOrder(), makeOrder({ orderNumber: 102 })]).split('\r\n');
    expect(lines).toHaveLength(3);
    expect(lines[0]).toBe(
      'Order no,Date,Time,Order type,Payment,Items,Subtotal,Extra charge,Taxable value,CGST,SGST,Round off,Total,Status,Void reason,Billed by,Voided by',
    );
  });

  it('writes the order with its items, amounts and time in IST', () => {
    const row = buildOrdersCsv([makeOrder()]).split('\r\n')[1];
    expect(row).toBe(
      '101,2026-12-28,02:14 PM,Takeaway,UPI,2 x Classic CrunchX; 1 x Masala Chaas,165,5,0,0,0,0,170,Sold,,,',
    );
  });

  it('writes the GST and round off of an order', () => {
    const row = buildOrdersCsv([
      makeOrder({
        gst: { percent: 5, pricesIncludeGst: false, taxableAmount: 186.5, cgst: 4.66, sgst: 4.67 },
        roundOff: -0.33,
        total: 196,
      }),
    ]).split('\r\n')[1];
    expect(row).toContain(',165,5,186.5,4.66,4.67,-0.33,196,Sold,');
  });

  it('writes who billed and who voided the order', () => {
    const row = buildOrdersCsv([
      makeOrder({
        billedBy: 'counter1@example.com',
        voidedAt: '2026-12-28T09:00:00.000Z',
        voidReason: 'Wrong item',
        voidedBy: 'admin@example.com',
      }),
    ]).split('\r\n')[1];
    expect(row).toContain(',Voided,Wrong item,counter1@example.com,admin@example.com');
  });

  it('marks a voided order and keeps its reason', () => {
    const csv = buildOrdersCsv([
      makeOrder({
        voidedAt: '2026-12-28T09:00:00.000Z',
        voidReason: 'Other: customer left, angry',
      }),
    ]);
    expect(csv.split('\r\n')[1]).toContain(',Voided,"Other: customer left, angry"');
  });

  it('quotes cells with commas and quotes', () => {
    const csv = buildOrdersCsv([
      makeOrder({ lines: [{ name: 'Fries, "large"', quantity: 1, unitPrice: 55 }] }),
    ]);
    expect(csv).toContain('"1 x Fries, ""large"""');
  });

  it('stops a text from being read as a spreadsheet formula', () => {
    const csv = buildOrdersCsv([makeOrder({ voidReason: '=HYPERLINK("x")' })]);
    expect(csv).toContain(`"'=HYPERLINK(""x"")"`);
  });
});
