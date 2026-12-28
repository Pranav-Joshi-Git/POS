import { SavedOrder, normalizeOrder } from './order-migration';

const OLD_ORDER = {
  id: '20261228-101',
  orderNumber: 101,
  isoDate: '2026-12-28',
  createdAt: '2026-12-28T10:00:00.000Z',
  orderType: 'takeaway',
  paymentMode: 'upi',
  lines: [],
  subtotal: 130,
  takeawayCharge: 5,
  total: 135,
} as SavedOrder;

describe('normalizeOrder', () => {
  it('gives an order from the first version names and an extra charge', () => {
    const order = normalizeOrder(OLD_ORDER);

    expect(order.orderTypeName).toBe('Takeaway');
    expect(order.paymentModeName).toBe('UPI');
    expect(order.extraCharge).toBe(5);
    expect('takeawayCharge' in order).toBe(false);
  });

  it('leaves a current order as it is', () => {
    const current = {
      ...OLD_ORDER,
      takeawayCharge: undefined,
      orderType: 'delivery',
      orderTypeName: 'Home Delivery',
      paymentMode: 'card',
      paymentModeName: 'Card',
      extraCharge: 20,
    };

    const order = normalizeOrder(current);
    expect(order.orderTypeName).toBe('Home Delivery');
    expect(order.paymentModeName).toBe('Card');
    expect(order.extraCharge).toBe(20);
  });

  it('uses the id as the name when it is not one of the first version choices', () => {
    const order = normalizeOrder({ ...OLD_ORDER, orderType: 'zomato' });
    expect(order.orderTypeName).toBe('zomato');
  });
});
