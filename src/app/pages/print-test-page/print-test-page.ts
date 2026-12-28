import { Component, computed, inject } from '@angular/core';
import { PrintService } from '../../services/print.service';
import { SettingsService } from '../../services/settings.service';
import { buildReceipt } from '../../utils/receipt-builder';
import { createSampleOrder } from '../../utils/sample-order';

// A screen for testing the printer (Admin only, opened from the Receipt tab in Settings).
// It prints a ruler (to check the line width) or a sample receipt.
@Component({
  selector: 'app-print-test-page',
  templateUrl: './print-test-page.html',
})
export class PrintTestPage {
  private readonly printService = inject(PrintService);
  private readonly settingsService = inject(SettingsService);

  protected readonly isAndroid = this.printService.isAndroid();

  // As wide as the receipt width in Settings: if the printer wraps or cuts this line, the width is wrong.
  protected readonly rulerText = computed(() => {
    const width = this.settingsService.settings().receiptWidth;
    const ruler = '1234567890'.repeat(Math.ceil(width / 10)).slice(0, width);
    const edges = '<' + '-'.repeat(width - 2) + '>';
    return [ruler, edges, ruler, 'Rs.100 Rs.1,250 (no rupee sign)', '', '', '', '', ''].join('\n');
  });

  protected readonly sampleText = computed(() => {
    const settings = this.settingsService.settings();
    return buildReceipt(createSampleOrder(settings), settings);
  });

  protected printWithRawBt(text: string): void {
    this.printService.printWithRawBt(text);
  }

  protected printWithBrowser(text: string): void {
    this.printService.printWithBrowser(text);
  }
}
