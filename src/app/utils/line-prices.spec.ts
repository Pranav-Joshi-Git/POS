import { Order } from '../models/order.model';
import { getBillLineAmounts } from './line-prices';

// An order with the given lines and GST (only the fields this function reads).
function makeOrder(
  lines: { quantity: number; unitPrice: number }[],
  gst: Order['gst'],
): Pick<Order, 'lines' | 'gst'> {
  return {
    lines: lines.map((line) => ({ name: 'Item', ...line })),
    gst,
  };
}

describe('getBillLineAmounts', () => {
  const gstInside = { percent: 5, pricesIncludeGst: true, cgst: 0, sgst: 0, taxableAmount: 157.14 };

  it('takes the GST out of each line when the prices include GST', () => {
    const order = makeOrder(
      [
        { quantity: 2, unitPrice: 65 },
        { quantity: 1, unitPrice: 35 },
      ],
      gstInside,
    );
    expect(getBillLineAmounts(order as Order)).toEqual([123.81, 33.33]);
  });

  it('makes the lines add up to the amount before GST, even after rounding', () => {
    // Three lines of 10 each: 9.52 + 9.52 + 9.52 = 28.56, but 30 / 1.05 = 28.57.
    const order = makeOrder(
      [
        { quantity: 1, unitPrice: 10 },
        { quantity: 1, unitPrice: 10 },
        { quantity: 1, unitPrice: 10 },
      ],
      { ...gstInside, taxableAmount: 28.57 },
    );
    const amounts = getBillLineAmounts(order as Order);

    expect(amounts).toEqual([9.52, 9.52, 9.53]);
  });

  it('leaves the lines alone when the GST is added on top', () => {
    const order = makeOrder([{ quantity: 2, unitPrice: 65 }], {
      ...gstInside,
      pricesIncludeGst: false,
      taxableAmount: 130,
    });
    expect(getBillLineAmounts(order as Order)).toEqual([130]);
  });

  it('leaves the lines alone when there is no GST', () => {
    const order = makeOrder([{ quantity: 3, unitPrice: 40 }], undefined);
    expect(getBillLineAmounts(order as Order)).toEqual([120]);
  });
});
