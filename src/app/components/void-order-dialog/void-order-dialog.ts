import { Component, computed, inject, input, output, signal } from '@angular/core';
import { OTHER_VOID_REASON } from '../../data/void-reasons';
import { SettingsService } from '../../services/settings.service';
import { SelectDropdown, SelectOption } from '../select-dropdown/select-dropdown';

// Popup shown before an order is voided. A reason must be chosen; "Other" needs a short description.
// Tapping outside the popup or pressing Escape cancels; only "Void order" confirms.
@Component({
  selector: 'app-void-order-dialog',
  imports: [SelectDropdown],
  templateUrl: './void-order-dialog.html',
  host: { '(document:keydown.escape)': 'cancelled.emit()' },
})
export class VoidOrderDialog {
  private readonly settingsService = inject(SettingsService);

  readonly orderNumber = input.required<number>();

  // Sends the final reason text, e.g. "Wrong item" or "Other: spilled on the way".
  readonly confirmed = output<string>();
  readonly cancelled = output<void>();

  protected readonly otherReason = OTHER_VOID_REASON;

  // The dropdown rows: the reasons from Settings, then "Other" last.
  protected readonly reasonOptions = computed<SelectOption[]>(() => {
    const reasons = [...this.settingsService.settings().voidReasons, OTHER_VOID_REASON];
    return reasons.map((reason) => ({ value: reason, label: reason }));
  });

  protected readonly selectedReason = signal(''); // empty until the cashier picks one
  protected readonly otherText = signal('');

  protected readonly inputClasses =
    'w-full rounded-xl border border-line bg-surface px-3 py-2.5 dark:border-line-dark dark:bg-surface-dark';

  // The Void button works only after a reason is picked (and described, for "Other").
  protected readonly canConfirm = computed(() => {
    if (this.selectedReason() === '') {
      return false;
    }
    if (this.selectedReason() === OTHER_VOID_REASON) {
      return this.otherText().trim() !== '';
    }
    return true;
  });

  // Called when Void order is tapped.
  protected onConfirm(): void {
    if (!this.canConfirm()) {
      return;
    }

    if (this.selectedReason() === OTHER_VOID_REASON) {
      this.confirmed.emit(`${OTHER_VOID_REASON}: ${this.otherText().trim()}`);
      return;
    }
    this.confirmed.emit(this.selectedReason());
  }
}
