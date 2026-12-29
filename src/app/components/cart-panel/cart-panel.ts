import { CurrencyPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { OptionPicker, PickerOption } from '../option-picker/option-picker';
import { AuthService } from '../../services/auth.service';
import { SettingsService } from '../../services/settings.service';
import { CartService } from '../../services/cart.service';
import { OrderService } from '../../services/order.service';
import { PrintService } from '../../services/print.service';
import { buildReceipt } from '../../utils/receipt-builder';
import { BillBreakdown } from '../bill-breakdown/bill-breakdown';
import { OrderConfirmDialog } from '../order-confirm-dialog/order-confirm-dialog';

// A short message shown after saving (green for success, red for error).
interface StatusMessage {
  text: string;
  isError: boolean;
}

// The cart on the right of the billing screen: items, order type, payment mode and totals.
@Component({
  selector: 'app-cart-panel',
  imports: [CurrencyPipe, BillBreakdown, OptionPicker, OrderConfirmDialog],
  templateUrl: './cart-panel.html',
  host: { class: 'block min-h-0' },
})
export class CartPanel {
  protected readonly cartService = inject(CartService);
  private readonly settingsService = inject(SettingsService);
  private readonly authService = inject(AuthService);
  private readonly orderService = inject(OrderService);
  private readonly printService = inject(PrintService);

  // One button per active order type. A type with a charge shows it, e.g. "+₹5".
  protected readonly orderTypeOptions = computed<PickerOption<string>[]>(() => {
    return this.settingsService.activeOrderTypes().map((orderType) => ({
      value: orderType.id,
      label: orderType.name,
      hint: orderType.charge > 0 ? `+₹${orderType.charge}` : undefined,
    }));
  });

  // The payment modes shown as pay buttons.
  protected readonly paymentModes = this.settingsService.activePaymentModes;

  // Up to three pay buttons in a row. More than that go on the next row.
  protected readonly payButtonColumns = computed(() => Math.min(this.paymentModes().length, 3));

  // True while the "Confirm order" popup is open.
  protected readonly isConfirmOpen = signal(false);

  // Called when a pay button (Cash, UPI, ...) is tapped: remembers the payment mode and opens the confirm popup.
  protected onPay(paymentModeId: string): void {
    this.cartService.paymentModeId.set(paymentModeId);
    this.isConfirmOpen.set(true);
  }

  // Message under the pay buttons: the last saved order (green) or an error (red).
  protected readonly statusMessage = signal<StatusMessage | null>(null);

  // True while an order is being saved, so a double tap cannot save it twice.
  private isSaving = false;

  // Called when "Confirm & Print" is tapped: saves the order, prints it (unless switched off in
  // Settings) and starts a fresh one. An order that was saved is never lost if printing does not work:
  // it can be printed again from the Orders screen.
  protected async onConfirmed(): Promise<void> {
    if (this.isSaving) {
      return;
    }
    this.isSaving = true;
    this.statusMessage.set(null);

    try {
      const order = await this.orderService.placeOrder({
        lines: this.cartService.lines(),
        orderTypeId: this.cartService.selectedOrderType()?.id ?? '',
        paymentModeId: this.cartService.selectedPaymentMode()?.id ?? '',
        billedBy: this.authService.user()?.email,
      });
      this.isConfirmOpen.set(false);
      this.cartService.clear();

      const settings = this.settingsService.settings();
      if (settings.printAfterOrder) {
        this.printService.print(buildReceipt(order, settings));
      }
      this.statusMessage.set({
        text: settings.printAfterOrder
          ? `Order #${order.orderNumber} saved and sent to the printer.`
          : `Order #${order.orderNumber} saved.`,
        isError: false,
      });
    } catch (error) {
      // The popup closes so the message is visible; the cart is kept, so the cashier can try again.
      this.isConfirmOpen.set(false);
      const text = error instanceof Error ? error.message : 'Could not save the order.';
      this.statusMessage.set({ text, isError: true });
    } finally {
      this.isSaving = false;
    }
  }

  // Called when the popup is cancelled. The cart is left as it was.
  protected onCancelled(): void {
    this.isConfirmOpen.set(false);
  }
}
