import { TestBed } from '@angular/core/testing';
import { DEFAULT_SETTINGS } from '../data/default-settings';
import { MenuItem } from '../models/menu-item.model';
import { AuthStorage } from './auth-storage';
import { ChangeLogStorage } from './change-log-storage';
import { LocalAuthStorage } from './local-auth-storage';
import { LocalChangeLogStorage } from './local-change-log-storage';
import { LocalOrderStorage } from './local-order-storage';
import { LocalSettingsStorage } from './local-settings-storage';
import { OrderService } from './order.service';
import { OrderStorage } from './order-storage';
import { SettingsService } from './settings.service';
import { SettingsStorage } from './settings-storage';

const CLASSIC: MenuItem = {
  id: 'a',
  category: 'Test',
  name: 'Classic CrunchX',
  description: '',
  price: 65,
  available: true,
};

describe('OrderService', () => {
  let service: OrderService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        { provide: OrderStorage, useClass: LocalOrderStorage },
        { provide: SettingsStorage, useClass: LocalSettingsStorage },
        { provide: ChangeLogStorage, useClass: LocalChangeLogStorage },
        { provide: AuthStorage, useClass: LocalAuthStorage },
      ],
    });
    service = TestBed.inject(OrderService);
  });

  it('saves a dine-in order with copied item names and prices', async () => {
    const order = await service.placeOrder({
      lines: [{ item: CLASSIC, quantity: 2 }],
      orderTypeId: 'dine-in',
      paymentModeId: 'cash',
    });

    expect(order.orderNumber).toBe(101);
    expect(order.orderTypeName).toBe('Dine-In');
    expect(order.paymentModeName).toBe('Cash');
    expect(order.lines).toEqual([
      { name: 'Classic CrunchX', quantity: 2, unitPrice: 65, category: 'Test' },
    ]);
    expect(order.subtotal).toBe(130);
    expect(order.extraCharge).toBe(0);
    expect(order.total).toBe(130);
  });

  it('copies the item description into the order, and leaves it out when empty', async () => {
    const combo: MenuItem = {
      ...CLASSIC,
      id: 'c',
      name: 'Combo',
      description: ' Crunchx + Chaas ',
    };
    const order = await service.placeOrder({
      lines: [
        { item: combo, quantity: 1 },
        { item: CLASSIC, quantity: 1 },
      ],
      orderTypeId: 'dine-in',
      paymentModeId: 'cash',
    });

    expect(order.lines[0].description).toBe('Crunchx + Chaas');
    expect(order.lines[1].description).toBeUndefined();
  });

  it('saves who billed the order and who voided it', async () => {
    const order = await service.placeOrder({
      lines: [{ item: CLASSIC, quantity: 1 }],
      orderTypeId: 'dine-in',
      paymentModeId: 'cash',
      billedBy: 'counter1@example.com',
    });
    expect(order.billedBy).toBe('counter1@example.com');

    const voided = await service.voidOrder(order.id, 'Wrong item', 'admin@example.com');
    expect(voided.voidedBy).toBe('admin@example.com');
  });

  it('adds the charge of the order type from the settings', async () => {
    const order = await service.placeOrder({
      lines: [{ item: CLASSIC, quantity: 1 }],
      orderTypeId: 'takeaway',
      paymentModeId: 'upi',
    });

    expect(order.extraCharge).toBe(5);
    expect(order.total).toBe(70);
  });

  it('works with an order type and payment mode added in the settings', async () => {
    const settingsService = TestBed.inject(SettingsService);
    await settingsService.saveSettings({
      ...DEFAULT_SETTINGS,
      paymentModes: [
        ...DEFAULT_SETTINGS.paymentModes,
        { id: 'card', name: 'Card', isActive: true },
      ],
      orderTypes: [
        ...DEFAULT_SETTINGS.orderTypes,
        { id: 'delivery', name: 'Delivery', charge: 20, isActive: true },
      ],
    });

    const order = await service.placeOrder({
      lines: [{ item: CLASSIC, quantity: 1 }],
      orderTypeId: 'delivery',
      paymentModeId: 'card',
    });

    expect(order.orderTypeName).toBe('Delivery');
    expect(order.paymentModeName).toBe('Card');
    expect(order.extraCharge).toBe(20);
    expect(order.total).toBe(85);
  });

  it('keeps the old name on an order after the setting is renamed', async () => {
    const settingsService = TestBed.inject(SettingsService);
    const order = await service.placeOrder({
      lines: [{ item: CLASSIC, quantity: 1 }],
      orderTypeId: 'takeaway',
      paymentModeId: 'upi',
    });

    await settingsService.saveSettings({
      ...DEFAULT_SETTINGS,
      orderTypes: [{ id: 'takeaway', name: 'Parcel', charge: 9, isActive: true }],
    });

    const [savedOrder] = await service.getTodaysOrders();
    expect(savedOrder.id).toBe(order.id);
    expect(savedOrder.orderTypeName).toBe('Takeaway');
    expect(savedOrder.extraCharge).toBe(5);
  });

  it('refuses an order type or payment mode that does not exist', async () => {
    const lines = [{ item: CLASSIC, quantity: 1 }];

    await expect(
      service.placeOrder({ lines, orderTypeId: 'nope', paymentModeId: 'cash' }),
    ).rejects.toThrow('order type');
    await expect(
      service.placeOrder({ lines, orderTypeId: 'dine-in', paymentModeId: 'nope' }),
    ).rejects.toThrow('payment mode');
  });

  it('voids an order with a trimmed reason', async () => {
    const order = await service.placeOrder({
      lines: [{ item: CLASSIC, quantity: 1 }],
      orderTypeId: 'dine-in',
      paymentModeId: 'cash',
    });

    const voided = await service.voidOrder(order.id, '  Customer left  ');

    expect(voided.voidReason).toBe('Customer left');
    expect(voided.voidedAt).toBeDefined();
  });

  it('refuses an empty order', async () => {
    await expect(
      service.placeOrder({ lines: [], orderTypeId: 'dine-in', paymentModeId: 'cash' }),
    ).rejects.toThrow('Add at least one item');
  });

  it('refuses a report range that is longer than the limit', async () => {
    await expect(service.getOrdersBetween('2026-11-01', '2026-12-28')).rejects.toThrow('at most');
    await expect(service.getOrdersBetween('2026-12-28', '2026-12-01')).rejects.toThrow('before');
  });

  it("lists today's orders", async () => {
    await service.placeOrder({
      lines: [{ item: CLASSIC, quantity: 1 }],
      orderTypeId: 'dine-in',
      paymentModeId: 'cash',
    });

    expect(await service.getTodaysOrders()).toHaveLength(1);
  });
});
