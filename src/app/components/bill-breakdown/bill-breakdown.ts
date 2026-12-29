import { CurrencyPipe } from '@angular/common';
import { Component, computed, input } from '@angular/core';
import { OrderTotals } from '../../models/cart.model';

// The lines above the Total: items before GST (or the subtotal), GST (CGST and SGST), order type charge
// and round off. A line that does not apply to the order is not shown.
// Used in the cart panel and in the confirm popup.
@Component({
  selector: 'app-bill-breakdown',
  imports: [CurrencyPipe],
  templateUrl: './bill-breakdown.html',
})
export class BillBreakdown {
  readonly totals = input.required<OrderTotals>();
  readonly orderTypeName = input<string>('');
  // true = always show the subtotal; false = only when something is added to it
  readonly alwaysShowSubtotal = input<boolean>(false);

  // Half of the GST rate: the rate of CGST and of SGST (2.5 for 5% GST).
  protected readonly halfGstRate = computed(() => (this.totals().gst?.percent ?? 0) / 2);

  // The subtotal helps only when something is added to it (or when the screen always shows it).
  protected readonly showSubtotal = computed(() => {
    return this.alwaysShowSubtotal() || this.totals().extraCharge > 0;
  });

  // Whole rupees show without decimals (₹65); amounts with paise show two (₹1.75).
  protected digitsFor(amount: number): string {
    return Number.isInteger(amount) ? '1.0-0' : '1.2-2';
  }
}
