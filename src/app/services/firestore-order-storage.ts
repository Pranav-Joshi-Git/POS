import { Injectable, inject } from '@angular/core';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  runTransaction,
  updateDoc,
  where,
} from 'firebase/firestore';
import { NewOrder, Order, isVoided } from '../models/order.model';
import { runDatabaseCall } from '../utils/database-error';
import { firestore } from './firebase-app';
import { OrderStorage } from './order-storage';
import { OutletSession } from './outlet-session';
import { ReadCounterService } from './read-counter.service';

// Keeps the orders in Firestore: one document per order in outlets/{outletId}/orders,
// and the last order number of each day in outlets/{outletId}/counters/{day}.
@Injectable()
export class FirestoreOrderStorage extends OrderStorage {
  private readonly outletSession = inject(OutletSession);
  private readonly readCounter = inject(ReadCounterService);

  async placeOrder(newOrder: NewOrder, firstOrderNumber: number): Promise<Order> {
    const outletId = await this.outletSession.whenKnown();
    const counterDocument = doc(firestore, 'outlets', outletId, 'counters', newOrder.isoDate);
    const orders = collection(firestore, 'outlets', outletId, 'orders');

    return runDatabaseCall(async () => {
      // One transaction: take the next number and save the order together. If two devices place
      // an order at the same moment, Firestore runs one of them again, so numbers are never repeated.
      const order = await runTransaction(firestore, async (transaction) => {
        const counter = await transaction.get(counterDocument);
        const lastNumber = counter.exists()
          ? (counter.data()['lastNumber'] as number)
          : firstOrderNumber - 1;
        const orderNumber = lastNumber + 1;

        const savedOrder: Order = {
          ...newOrder,
          id: `${newOrder.isoDate.replaceAll('-', '')}-${orderNumber}`,
          orderNumber,
        };
        transaction.set(counterDocument, { lastNumber: orderNumber });
        transaction.set(doc(orders, savedOrder.id), savedOrder);
        return savedOrder;
      });
      this.readCounter.addRequest(1);
      return order;
    });
  }

  async voidOrder(
    orderId: string,
    voidedAt: string,
    voidReason: string,
    voidedBy?: string,
  ): Promise<Order> {
    const outletId = await this.outletSession.whenKnown();
    const orderDocument = doc(firestore, 'outlets', outletId, 'orders', orderId);

    return runDatabaseCall(async () => {
      const snapshot = await getDoc(orderDocument);
      this.readCounter.addRequest(1);
      if (!snapshot.exists()) {
        throw new Error('This order could not be found.');
      }
      const order = snapshot.data() as Order;
      if (isVoided(order)) {
        throw new Error('This order is already voided.');
      }

      // Only these fields may ever change on a saved order (the security rules insist on it).
      await updateDoc(orderDocument, { voidedAt, voidReason, voidedBy });
      return { ...order, voidedAt, voidReason, voidedBy };
    });
  }

  async getOrdersBetween(fromIsoDate: string, toIsoDate: string): Promise<Order[]> {
    const outletId = await this.outletSession.whenKnown();
    const orders = collection(firestore, 'outlets', outletId, 'orders');

    return runDatabaseCall(async () => {
      const snapshot = await getDocs(
        query(orders, where('isoDate', '>=', fromIsoDate), where('isoDate', '<=', toIsoDate)),
      );
      this.readCounter.addRequest(snapshot.size);
      return this.sortOldestFirst(
        snapshot.docs.map((orderDocument) => orderDocument.data() as Order),
      );
    });
  }

  async getOrdersByDate(isoDate: string): Promise<Order[]> {
    return this.getOrdersBetween(isoDate, isoDate);
  }

  // Firestore does not promise an order for the results, so sort by day and then by order number.
  private sortOldestFirst(orders: Order[]): Order[] {
    return orders.sort(
      (first, second) =>
        first.isoDate.localeCompare(second.isoDate) || first.orderNumber - second.orderNumber,
    );
  }
}
