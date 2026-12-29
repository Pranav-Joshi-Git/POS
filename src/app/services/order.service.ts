import { Injectable, inject } from '@angular/core';
import { CartLine } from '../models/cart.model';
import { NewOrder, Order } from '../models/order.model';
import { calculateTotals } from '../utils/order-totals';
import { getRangeError } from '../utils/date-range';
import { getIstIsoDate } from '../utils/ist-date';
import { OrderStorage } from './order-storage';
import { SettingsService } from './settings.service';

// What the cashier chose for an order.
export interface OrderRequest {
  lines: CartLine[];
  orderTypeId: string;
  paymentModeId: string;
  billedBy?: string; // email of the signed-in login, saved on the order
}

// Turns the cart into a saved order.
@Injectable({ providedIn: 'root' })
export class OrderService {
  private readonly storage = inject(OrderStorage);
  private readonly settingsService = inject(SettingsService);

  // Saves the order and returns it with its order number. The name and price of each item are
  // copied into the order too, so later menu changes never alter old orders.
  async placeOrder(request: OrderRequest): Promise<Order> {
    if (request.lines.length === 0) {
      throw new Error('Add at least one item to the order.');
    }

    // The names and the charge are copied into the order, so editing the settings later
    // never changes old orders.
    const settings = this.settingsService.settings();
    const orderType = settings.orderTypes.find((type) => type.id === request.orderTypeId);
    const paymentMode = settings.paymentModes.find((mode) => mode.id === request.paymentModeId);
    if (!orderType) {
      throw new Error('Choose an order type.');
    }
    if (!paymentMode) {
      throw new Error('Choose a payment mode.');
    }

    // The GST settings of this moment are worked into the order and saved with it.
    const totals = calculateTotals(request.lines, orderType, settings);
    const now = new Date();

    const newOrder: NewOrder = {
      isoDate: getIstIsoDate(now),
      createdAt: now.toISOString(),
      orderType: orderType.id,
      orderTypeName: orderType.name,
      paymentMode: paymentMode.id,
      paymentModeName: paymentMode.name,
      lines: request.lines.map((line) => ({
        name: line.item.name,
        quantity: line.quantity,
        unitPrice: line.item.price,
        category: line.item.category,
        // Left out when empty, so items without a description save nothing extra.
        description: line.item.description.trim() !== '' ? line.item.description.trim() : undefined,
      })),
      subtotal: totals.subtotal,
      extraCharge: totals.extraCharge,
      // Left out of the saved order when they do not apply.
      gst: totals.gst ?? undefined,
      roundOff: totals.roundOff !== 0 ? totals.roundOff : undefined,
      total: totals.total,
      billedBy: request.billedBy,
    };

    return this.storage.placeOrder(newOrder, settings.firstOrderNumber);
  }

  // Cancels an order. The reason is optional; voidedBy is the email of the signed-in login.
  // Returns the updated order.
  voidOrder(orderId: string, reason: string, voidedBy?: string): Promise<Order> {
    return this.storage.voidOrder(orderId, new Date().toISOString(), reason.trim(), voidedBy);
  }

  // Returns the orders from one day to another (both included). Refuses a range that is
  // backwards or longer than the Reports limit (a Settings value), so a mistake cannot read thousands of orders.
  getOrdersBetween(fromIsoDate: string, toIsoDate: string): Promise<Order[]> {
    const rangeError = getRangeError(
      fromIsoDate,
      toIsoDate,
      this.settingsService.settings().maxReportDays,
    );
    if (rangeError !== '') {
      return Promise.reject(new Error(rangeError));
    }
    return this.storage.getOrdersBetween(fromIsoDate, toIsoDate);
  }

  // Returns the orders of one day (isoDate like "2026-12-28"), oldest first.
  getOrdersByDate(isoDate: string): Promise<Order[]> {
    return this.storage.getOrdersByDate(isoDate);
  }

  // Returns today's orders (today in IST), oldest first.
  getTodaysOrders(): Promise<Order[]> {
    return this.getOrdersByDate(getIstIsoDate(new Date()));
  }
}
