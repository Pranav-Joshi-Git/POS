import { getBrowserPrintFontSize } from './print-font';

describe('getBrowserPrintFontSize', () => {
  it('fits a 32 character line in the printable width', () => {
    const size = getBrowserPrintFontSize('x'.repeat(32));
    // 32 characters at 0.6 of the size each must not be wider than 181px.
    expect(32 * 0.6 * size).toBeLessThanOrEqual(181);
    expect(size).toBeGreaterThan(9);
  });

  it('uses a smaller font for longer lines', () => {
    const size32 = getBrowserPrintFontSize('x'.repeat(32));
    const size45 = getBrowserPrintFontSize('x'.repeat(45));
    expect(size45).toBeLessThan(size32);
  });

  it('is decided by the longest line only', () => {
    const text = ['short', 'x'.repeat(40), 'tiny'].join('\n');
    expect(getBrowserPrintFontSize(text)).toBe(getBrowserPrintFontSize('x'.repeat(40)));
  });

  it('stays between the smallest and the biggest size', () => {
    expect(getBrowserPrintFontSize('x')).toBe(12);
    expect(getBrowserPrintFontSize('x'.repeat(200))).toBe(7);
  });
});
