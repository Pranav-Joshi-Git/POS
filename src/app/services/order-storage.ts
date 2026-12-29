import { NewOrder, Order } from '../models/order.model';

// What the app needs from "somewhere that stores the orders".
// LocalOrderStorage keeps them in the browser; a Firestore version can replace it later.
export abstract class OrderStorage {
  // Saves a new order and gives it the next order number of its day (101, 102, ...).
  // The storage hands out the number so that two devices can never get the same one.
  // `firstOrderNumber` is the number the first order of a day gets (a Settings value).
  abstract placeOrder(newOrder: NewOrder, firstOrderNumber: number): Promise<Order>;

  // Cancels an order. It stays on record, marked as voided with the time, reason and who did it.
  // Fails if the order does not exist or is already voided. Returns the updated order.
  abstract voidOrder(
    orderId: string,
    voidedAt: string,
    voidReason: string,
    voidedBy?: string,
  ): Promise<Order>;

  // Returns all orders from the first day to the last day, both included, oldest first.
  abstract getOrdersBetween(fromIsoDate: string, toIsoDate: string): Promise<Order[]>;

  // Returns all orders of one day (isoDate like "2026-12-28"), oldest first.
  abstract getOrdersByDate(isoDate: string): Promise<Order[]>;
}
