import { Injectable, computed, inject, signal } from '@angular/core';
import { MenuItem } from '../models/menu-item.model';
import { SettingsService } from './settings.service';
import { CartLine } from '../models/cart.model';
import { calculateTotals } from '../utils/order-totals';

// Holds the order being built at the counter: items, order type and payment mode.
@Injectable({ providedIn: 'root' })
export class CartService {
  private readonly settingsService = inject(SettingsService);

  readonly lines = signal<CartLine[]>([]);

  // What the cashier picked. An empty text means "nothing picked yet", which uses the first choice.
  readonly orderTypeId = signal('');
  readonly paymentModeId = signal('');

  // The order type in use: the picked one, or the first active one. It is null only if none is active.
  readonly selectedOrderType = computed(() => {
    const activeOrderTypes = this.settingsService.activeOrderTypes();
    const picked = activeOrderTypes.find((orderType) => orderType.id === this.orderTypeId());
    return picked ?? activeOrderTypes[0] ?? null;
  });

  // The payment mode in use: the picked one, or the first active one.
  readonly selectedPaymentMode = computed(() => {
    const activeModes = this.settingsService.activePaymentModes();
    const picked = activeModes.find((paymentMode) => paymentMode.id === this.paymentModeId());
    return picked ?? activeModes[0] ?? null;
  });

  // Recalculated automatically whenever the lines or the order type (and its charge) change.
  readonly totals = computed(() => {
    const orderTypeCharge = this.selectedOrderType()?.charge ?? 0;
    return calculateTotals(this.lines(), orderTypeCharge);
  });

  // Adds one of the item. If it is already in the cart, increases its quantity instead.
  addItem(item: MenuItem): void {
    const alreadyInCart = this.lines().some((line) => line.item.id === item.id);
    if (alreadyInCart) {
      this.changeQuantity(item.id, 1);
      return;
    }
    this.lines.update((lines) => [...lines, { item, quantity: 1 }]);
  }

  // Adds or subtracts from an item's quantity. The row disappears when it reaches zero.
  changeQuantity(itemId: string, change: number): void {
    const updatedLines = this.lines().map((line) => {
      if (line.item.id === itemId) {
        return { ...line, quantity: line.quantity + change };
      }
      return line;
    });
    this.lines.set(updatedLines.filter((line) => line.quantity > 0));
  }

  // Removes an item from the cart completely.
  removeItem(itemId: string): void {
    this.lines.update((lines) => lines.filter((line) => line.item.id !== itemId));
  }

  // Empties the cart and puts the order type and payment mode back to the first choices.
  clear(): void {
    this.lines.set([]);
    this.orderTypeId.set('');
    this.paymentModeId.set('');
  }
}
