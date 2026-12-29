import { Injectable } from '@angular/core';
import { NewOrder, Order, isVoided } from '../models/order.model';
import { SavedOrder, normalizeOrder } from '../utils/order-migration';
import { OrderStorage } from './order-storage';

const STORAGE_KEY = 'crunchx-orders';

// Stores the orders in this browser (localStorage). Used while building the app, before Firebase.
@Injectable()
export class LocalOrderStorage extends OrderStorage {
  async placeOrder(newOrder: NewOrder, firstOrderNumber: number): Promise<Order> {
    const allOrders = this.readOrders();

    // The next number is one more than the highest number already used on that day.
    const ordersOfDay = allOrders.filter((order) => order.isoDate === newOrder.isoDate);
    const highestNumber = Math.max(firstOrderNumber - 1, ...ordersOfDay.map((o) => o.orderNumber));
    const orderNumber = highestNumber + 1;

    const order: Order = {
      ...newOrder,
      id: `${newOrder.isoDate.replaceAll('-', '')}-${orderNumber}`,
      orderNumber,
    };

    localStorage.setItem(STORAGE_KEY, JSON.stringify([...allOrders, order]));
    return order;
  }

  async voidOrder(
    orderId: string,
    voidedAt: string,
    voidReason: string,
    voidedBy?: string,
  ): Promise<Order> {
    const allOrders = this.readOrders();
    const index = allOrders.findIndex((order) => order.id === orderId);

    if (index === -1) {
      throw new Error('This order could not be found.');
    }
    if (isVoided(allOrders[index])) {
      throw new Error('This order is already voided.');
    }

    const voidedOrder: Order = { ...allOrders[index], voidedAt, voidReason, voidedBy };
    allOrders[index] = voidedOrder;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(allOrders));
    return voidedOrder;
  }

  async getOrdersBetween(fromIsoDate: string, toIsoDate: string): Promise<Order[]> {
    // Dates like "2026-12-28" sort correctly as plain text.
    return this.readOrders().filter(
      (order) => order.isoDate >= fromIsoDate && order.isoDate <= toIsoDate,
    );
  }

  async getOrdersByDate(isoDate: string): Promise<Order[]> {
    return this.readOrders().filter((order) => order.isoDate === isoDate);
  }

  // Reads every saved order. Returns an empty list when nothing is saved yet.
  private readOrders(): Order[] {
    const savedText = localStorage.getItem(STORAGE_KEY);
    if (!savedText) {
      return [];
    }
    // Orders saved by older versions of the app are brought up to date as they are read.
    return (JSON.parse(savedText) as SavedOrder[]).map(normalizeOrder);
  }
}
