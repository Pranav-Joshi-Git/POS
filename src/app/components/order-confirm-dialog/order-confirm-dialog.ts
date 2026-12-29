import { CurrencyPipe } from '@angular/common';
import { Component, computed, inject, output } from '@angular/core';
import { BillBreakdown } from '../bill-breakdown/bill-breakdown';
import { OptionPicker, PickerOption } from '../option-picker/option-picker';
import { CartService } from '../../services/cart.service';
import { SettingsService } from '../../services/settings.service';

// Popup shown after tapping Cash or UPI. Lets the cashier check the order before it is saved.
// Tapping outside the popup or pressing Escape cancels; only "Confirm & Print" confirms.
@Component({
  selector: 'app-order-confirm-dialog',
  imports: [CurrencyPipe, BillBreakdown, OptionPicker],
  templateUrl: './order-confirm-dialog.html',
  host: { '(document:keydown.escape)': 'cancelled.emit()' },
})
export class OrderConfirmDialog {
  protected readonly cartService = inject(CartService);

  readonly confirmed = output<void>();
  readonly cancelled = output<void>();

  private readonly settingsService = inject(SettingsService);

  // One button per active payment mode, so the payment can still be changed here.
  protected readonly paymentModeOptions = computed<PickerOption<string>[]>(() => {
    return this.settingsService
      .activePaymentModes()
      .map((paymentMode) => ({ value: paymentMode.id, label: paymentMode.name }));
  });
}
