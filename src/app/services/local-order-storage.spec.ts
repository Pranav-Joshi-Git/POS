import { DEFAULT_SETTINGS } from '../data/default-settings';
import { NewOrder } from '../models/order.model';
import { LocalOrderStorage } from './local-order-storage';

const FIRST_ORDER_NUMBER = DEFAULT_SETTINGS.firstOrderNumber;

function makeNewOrder(isoDate: string): NewOrder {
  return {
    isoDate,
    createdAt: `${isoDate}T10:00:00.000Z`,
    orderType: 'dine-in',
    orderTypeName: 'Dine-In',
    paymentMode: 'cash',
    paymentModeName: 'Cash',
    lines: [{ name: 'Classic CrunchX', quantity: 1, unitPrice: 65 }],
    subtotal: 65,
    extraCharge: 0,
    total: 65,
  };
}

describe('LocalOrderStorage', () => {
  let storage: LocalOrderStorage;

  beforeEach(() => {
    localStorage.clear();
    storage = new LocalOrderStorage();
  });

  it('numbers the first order of the day 101 and counts up', async () => {
    const first = await storage.placeOrder(makeNewOrder('2026-12-28'), FIRST_ORDER_NUMBER);
    const second = await storage.placeOrder(makeNewOrder('2026-12-28'), FIRST_ORDER_NUMBER);

    expect(first.orderNumber).toBe(101);
    expect(first.id).toBe('20261228-101');
    expect(second.orderNumber).toBe(102);
  });

  it('starts again at 101 on a new day', async () => {
    await storage.placeOrder(makeNewOrder('2026-12-28'), FIRST_ORDER_NUMBER);
    const nextDay = await storage.placeOrder(makeNewOrder('2026-12-29'), FIRST_ORDER_NUMBER);

    expect(nextDay.orderNumber).toBe(101);
    expect(nextDay.id).toBe('20261229-101');
  });

  it('returns only the orders of the asked day', async () => {
    await storage.placeOrder(makeNewOrder('2026-12-28'), FIRST_ORDER_NUMBER);
    await storage.placeOrder(makeNewOrder('2026-12-28'), FIRST_ORDER_NUMBER);
    await storage.placeOrder(makeNewOrder('2026-12-29'), FIRST_ORDER_NUMBER);

    const orders = await storage.getOrdersByDate('2026-12-28');
    expect(orders.map((order) => order.orderNumber)).toEqual([101, 102]);
  });

  it('voids an order and keeps it on record', async () => {
    const order = await storage.placeOrder(makeNewOrder('2026-12-28'), FIRST_ORDER_NUMBER);

    const voided = await storage.voidOrder(order.id, '2026-12-28T11:00:00.000Z', 'Wrong item');

    expect(voided.voidedAt).toBe('2026-12-28T11:00:00.000Z');
    expect(voided.voidReason).toBe('Wrong item');
    const orders = await storage.getOrdersByDate('2026-12-28');
    expect(orders).toHaveLength(1);
    expect(orders[0].voidedAt).toBeDefined();
  });

  it('does not reuse the number of a voided order', async () => {
    const order = await storage.placeOrder(makeNewOrder('2026-12-28'), FIRST_ORDER_NUMBER);
    await storage.voidOrder(order.id, '2026-12-28T11:00:00.000Z', '');

    const next = await storage.placeOrder(makeNewOrder('2026-12-28'), FIRST_ORDER_NUMBER);
    expect(next.orderNumber).toBe(102);
  });

  it('refuses to void a missing or already voided order', async () => {
    const order = await storage.placeOrder(makeNewOrder('2026-12-28'), FIRST_ORDER_NUMBER);
    await storage.voidOrder(order.id, '2026-12-28T11:00:00.000Z', '');

    await expect(storage.voidOrder(order.id, '2026-12-28T12:00:00.000Z', '')).rejects.toThrow(
      'already voided',
    );
    await expect(storage.voidOrder('nope', '2026-12-28T12:00:00.000Z', '')).rejects.toThrow(
      'could not be found',
    );
  });

  it('returns the orders between two days, both included', async () => {
    await storage.placeOrder(makeNewOrder('2026-12-27'), FIRST_ORDER_NUMBER);
    await storage.placeOrder(makeNewOrder('2026-12-28'), FIRST_ORDER_NUMBER);
    await storage.placeOrder(makeNewOrder('2026-12-29'), FIRST_ORDER_NUMBER);
    await storage.placeOrder(makeNewOrder('2026-12-30'), FIRST_ORDER_NUMBER);

    const orders = await storage.getOrdersBetween('2026-12-28', '2026-12-29');
    expect(orders.map((order) => order.isoDate)).toEqual(['2026-12-28', '2026-12-29']);
  });

  it('keeps the orders after the storage is created again', async () => {
    await storage.placeOrder(makeNewOrder('2026-12-28'), FIRST_ORDER_NUMBER);

    const newStorage = new LocalOrderStorage();
    const next = await newStorage.placeOrder(makeNewOrder('2026-12-28'), FIRST_ORDER_NUMBER);
    expect(next.orderNumber).toBe(102);
  });

  it('brings orders saved by the first version of the app up to date', async () => {
    localStorage.setItem(
      'crunchx-orders',
      JSON.stringify([
        {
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
        },
      ]),
    );

    const [order] = await storage.getOrdersByDate('2026-12-28');
    expect(order.orderTypeName).toBe('Takeaway');
    expect(order.paymentModeName).toBe('UPI');
    expect(order.extraCharge).toBe(5);
  });

  it('starts the day at the first order number it is given', async () => {
    const order = await storage.placeOrder(makeNewOrder('2026-12-28'), 1);
    const next = await storage.placeOrder(makeNewOrder('2026-12-28'), 1);
    expect(order.orderNumber).toBe(1);
    expect(next.orderNumber).toBe(2);
  });
});
