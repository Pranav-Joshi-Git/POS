// The width the text may use in the browser print window, in CSS pixels (about 48mm: the part of a
// 58mm roll that a thermal printer can actually print).
const PRINTABLE_WIDTH_PX = 181;

// In a monospace font every character is about 0.6 times as wide as the font size.
const CHARACTER_WIDTH_RATIO = 0.6;

// Never smaller than this (too small to read) or bigger than this (looks odd on short lines).
const SMALLEST_FONT_PX = 7;
const BIGGEST_FONT_PX = 12;

// The font size (in pixels) that makes the longest line of the text just fit the printable width,
// so the lines never wrap whatever the receipt width in Settings is.
export function getBrowserPrintFontSize(text: string): number {
  const longestLine = Math.max(1, ...text.split('\n').map((line) => line.length));
  const fittingSize = PRINTABLE_WIDTH_PX / (longestLine * CHARACTER_WIDTH_RATIO);
  const size = Math.min(BIGGEST_FONT_PX, Math.max(SMALLEST_FONT_PX, fittingSize));
  return Math.round(size * 10) / 10;
}
