import { Injectable } from '@angular/core';
import { looksLikeAndroidDevice } from '../utils/android-device';
import { getBrowserPrintFontSize } from '../utils/print-font';

// Sends receipt text to the printer.
// RawBT (an Android app) receives the text and prints it on the Bluetooth / USB printer.
// "Browser print" opens the normal print window, which is the fallback when RawBT is not available.
@Injectable({ providedIn: 'root' })
export class PrintService {
  // True on an Android device, where RawBT can be installed. Also true when Chrome's "Desktop site"
  // mode is on, which hides the word Android (see utils/android-device.ts).
  isAndroid(): boolean {
    return looksLikeAndroidDevice({
      userAgent: navigator.userAgent,
      platform: navigator.platform,
      maxTouchPoints: navigator.maxTouchPoints,
      hasCoarsePointer: matchMedia('(pointer: coarse)').matches,
    });
  }

  // Prints with RawBT on Android, and with the browser's print window everywhere else.
  print(text: string): void {
    if (this.isAndroid()) {
      this.printWithRawBt(text);
    } else {
      this.printWithBrowser(text);
    }
  }

  // Hands the text to the RawBT app through its "rawbt:" link. RawBT must be installed.
  printWithRawBt(text: string): void {
    window.location.href = 'rawbt:base64,' + this.toBase64(text);
  }

  // Opens the browser's print window with the text on a 58mm wide page. The text is shown in a
  // smooth monospace font, sized so the longest line just fits the width of the paper.
  printWithBrowser(text: string): void {
    const fontSize = getBrowserPrintFontSize(text);
    const frame = document.createElement('iframe');
    frame.style.position = 'fixed';
    frame.style.width = '0';
    frame.style.height = '0';
    frame.style.border = '0';
    document.body.appendChild(frame);

    const frameDocument = frame.contentDocument;
    if (!frameDocument || !frame.contentWindow) {
      frame.remove();
      return;
    }

    frameDocument.open();
    frameDocument.write(
      '<html><head><style>' +
        '@page { size: 58mm auto; margin: 0; }' +
        'body { margin: 0; padding: 0 5mm; }' +
        'pre { margin: 0; font: ' +
        fontSize +
        'px/1.25 "DejaVu Sans Mono", "Roboto Mono", "Droid Sans Mono", monospace; }' +
        '</style></head><body><pre></pre></body></html>',
    );
    frameDocument.close();
    frameDocument.querySelector('pre')!.textContent = text;

    frame.contentWindow.focus();
    frame.contentWindow.print();
    setTimeout(() => frame.remove(), 60000);
  }

  // Turns text into base64 (the form RawBT expects), keeping any special characters intact.
  private toBase64(text: string): string {
    const bytes = new TextEncoder().encode(text);
    let binary = '';
    for (const byte of bytes) {
      binary += String.fromCharCode(byte);
    }
    return btoa(binary);
  }
}
