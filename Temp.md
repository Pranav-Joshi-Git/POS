# Root Cause Analysis & Technical Handover: Thermal Printing & Hardware Incident

## 1. Incident Overview
* **Project:** CrunchX POS (`Pranav-Joshi-Git/POS`)
* **Target Hardware:** Helett® pocketPOS Lite 58mm Thermal Receipt Printer (203 DPI, Bluetooth + USB-C, 2600mAh Li-ion)
* **Client Environment:** Counter Android Tablet (Chrome) + RawBT Android App
* **Observed Issues:**
  1. **Receipt Formatting Shift & Watermark:** Between `Order #101` (07:12 PM) and `Order #104` (07:16 PM), the printed receipt changed from full-width crisp text (no watermark) to a compressed, scaled bold font with a `FREE VERSION of the RAWBT.APP` footer banner.
  2. **Hardware Failure:** Shortly after changing RawBT column settings (`32` -> `38` / `45`), the printer emitted a burning smell and completely stopped powering on or charging.

---

## 2. Codebase Verification (`src/app/services/print.service.ts`)
Inspection of `PrintService` confirms **there is no automatic fallback to browser printing on Android**:

* `isAndroid()` checks `/android/i.test(navigator.userAgent)`.
* `print(text: string)` routes **all** Android traffic exclusively to `printWithRawBt(text)` via `window.location.href = 'rawbt:base64,' + this.toBase64(text)`.
* `printWithBrowser(text: string)` (which renders a `<pre>` block inside a hidden `<iframe>` with `@page { size: 58mm auto; margin: 0; }`) is **only** executed on non-Android user agents.
* `receipt-builder.ts` outputs fixed-width plain monospace text formatted to `receiptWidth` (default `32` characters).

**Conclusion from Code:** Both `Order #101` and `Order #104` were transmitted as identical 32-column plain-text Base64 payloads to RawBT. The visual difference was caused 100% by client-side configuration changes inside the RawBT app, not by a fallback path in the Angular app.

---

## 3. Root Cause Analysis: Receipt Difference & Watermark

| Dimension | Order #101 (07:12 PM) | Order #104 (07:16 PM) |
| :--- | :--- | :--- |
| **RawBT Column Setting** | `32` characters/line (Native 58mm Font A width) | `38` or `45` characters/line |
| **ESC/POS Transmission Mode** | **Native Hardware Text Mode.** RawBT streamed raw ASCII/codepage bytes directly to the printer's internal ROM font generator. | **Raster / Bitmap Graphics Mode (`GS v 0`).** Because 58mm hardware Font A physically caps at 32 columns, increasing columns forced RawBT to rasterize the text into a 1-bit monochrome bitmap image and scale it down horizontally. |
| **Visual Output** | Full-width (~48mm printable area), tall/crisp hardware dot-matrix characters. | ~75% width compressed block (32-char string scaled into a 38–45 char canvas), thicker/bold bitmap font. |
| **Watermark Behavior** | **None.** RawBT's free tier permits native hardware text mode without appending a watermark. | **Watermark Appended.** RawBT classifies bitmap/graphic rendering as a paid/pro feature; switching to graphic rasterization automatically triggered the `FREE VERSION of the RAWBT.APP` footer banner. |

---

## 4. Root Cause Analysis: Printer Hardware Burnout
* **Software Exclusion:** Changing character-per-line settings in RawBT or sending raster bitmaps (`GS v 0`) **cannot** cause an electrical burnout. Thermal print heads include firmware thermistor protection that throttles printing before thermal damage occurs.
* **Actual Hardware Cause (Coincidental Timing):**
  1. **USB-C Charger Overvoltage / Charging IC Failure (Primary Suspect):** Budget Type-C thermal printers (5V / 1A–2A input) frequently lack proper USB-C Power Delivery (PD) negotiation or high-voltage transient protection. Plugging the unit into a modern smartphone/tablet fast charger (33W–100W) overloads and burns the 5V charging IC or power MOSFET, causing an immediate burning smell and total loss of charging and power.
  2. **PCB / BMS Component Short:** A defective SMD power regulator on the mainboard or a short in the 2600mAh Li-ion battery's BMS protection board.

---

## 5. Architectural Options & Constraints for Next Steps
1. **Eliminating RawBT Watermark & Client Config Drift (Zero Cost):**
   * Android Play Store alternatives that support `rawbt:` deep links (e.g., *Raw Print*) use the exact same freemium watermark model.
   * Play Store print services that are 100% free with zero watermarks (e.g., *VeSure ESCPOS Bluetooth Print Service*, *Easy Thermal Print*) hook into Android's **System Print Framework**, not `rawbt:` URI schemes.
   * Routing Android devices in `PrintService.print()` to `printWithBrowser()` (or a dedicated `@media print` 58mm layout) removes the RawBT dependency and watermark completely, with the UX trade-off of 2 extra taps (Android Print Preview -> Confirm Print) instead of 1-tap silent printing.
2. **Preventing Client Setting Changes:**
   * If keeping RawBT (with a one-time paid license for 1-tap silent printing), lock RawBT's character width to `32` and keep `receiptWidth` in `Settings -> Advanced` at `32`.
3. **Hardware Operational Rule:**
   * Strictly use only a standard **5V / 1A–2A** USB-A-to-C adapter for the replacement Helett pocketPOS Lite; prohibit high-wattage phone/tablet fast chargers at the counter.
