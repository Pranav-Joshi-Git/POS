import { Component, computed, inject } from '@angular/core';
import { PrintService } from '../../services/print.service';
import { SettingsService } from '../../services/settings.service';
import { buildReceipt } from '../../utils/receipt-builder';
import { createSampleOrder } from '../../utils/sample-order';

// One line of the device information box: what the browser reports about this device.
interface DeviceInfoRow {
  label: string;
  value: string;
}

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

  // What the browser tells us about this device (shown at the bottom of the screen).
  protected readonly deviceInfo = this.readDeviceInfo();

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

  // Collects what the browser reports: the user agent, the platform, the touchscreen and the pointer.
  // Open this screen in normal mode and in "Desktop site" mode and compare, to see which values change.
  private readDeviceInfo(): DeviceInfoRow[] {
    const modernNavigator = navigator as Navigator & {
      userAgentData?: { platform: string; mobile: boolean };
    };
    const clientHints = modernNavigator.userAgentData;

    return [
      { label: 'App thinks this is Android', value: this.isAndroid ? 'yes' : 'no' },
      { label: 'User agent', value: navigator.userAgent },
      { label: 'Platform', value: navigator.platform },
      {
        label: 'Client hints platform',
        value: clientHints ? clientHints.platform : 'not available',
      },
      {
        label: 'Client hints mobile',
        value: clientHints ? String(clientHints.mobile) : 'not available',
      },
      { label: 'Touch points', value: String(navigator.maxTouchPoints) },
      { label: 'Finger pointer (coarse)', value: String(matchMedia('(pointer: coarse)').matches) },
      { label: 'Hover possible', value: String(matchMedia('(hover: hover)').matches) },
      { label: 'Screen size', value: `${screen.width} x ${screen.height}` },
      { label: 'Window size', value: `${window.innerWidth} x ${window.innerHeight}` },
    ];
  }

  protected printWithRawBt(text: string): void {
    this.printService.printWithRawBt(text);
  }

  protected printWithBrowser(text: string): void {
    this.printService.printWithBrowser(text);
  }
}
