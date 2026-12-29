import { DEFAULT_SETTINGS } from '../data/default-settings';
import { AmountSettings, calculateAmounts, formatPercent } from './order-amounts';

// Settings with GST switched off; each test turns on what it needs.
const OFF: AmountSettings = {
  gstEnabled: false,
  gstPercent: DEFAULT_SETTINGS.gstPercent,
  pricesIncludeGst: false,
};

describe('calculateAmounts', () => {
  describe('with GST off', () => {
    it('just adds the order type charge', () => {
      const amounts = calculateAmounts(165, 5, OFF);
      expect(amounts).toEqual({ gst: null, roundOff: 0, total: 170 });
    });

    it('ignores a rate that is set but switched off', () => {
      const amounts = calculateAmounts(100, 0, { ...OFF, gstPercent: 18 });
      expect(amounts.total).toBe(100);
      expect(amounts.gst).toBeNull();
    });
  });

  describe('GST added on top of the prices', () => {
    const gstOnTop: AmountSettings = {
      ...OFF,
      gstEnabled: true,
      gstPercent: 5,
      pricesIncludeGst: false,
    };

    it('adds 5% and splits it into CGST and SGST, rounding the total to the rupee', () => {
      // 65 + 3.25 GST = 68.25, rounded to 68 (round off -0.25). 3.25 splits as 1.62 + 1.63.
      const amounts = calculateAmounts(65, 0, gstOnTop);

      expect(amounts.gst).toEqual({
        percent: 5,
        pricesIncludeGst: false,
        taxableAmount: 65,
        cgst: 1.62,
        sgst: 1.63,
      });
      expect(amounts.roundOff).toBe(-0.25);
      expect(amounts.total).toBe(68);
    });

    it('does not tax the order type charge, it is added after the GST', () => {
      // GST on the items only: 5% of 165 = 8.25 (4.12 + 4.13). Total 165 + 8.25 + 5 = 178.25 -> 178.
      const amounts = calculateAmounts(165, 5, gstOnTop);

      expect(amounts.gst?.taxableAmount).toBe(165);
      expect(amounts.gst?.cgst).toBe(4.12);
      expect(amounts.gst?.sgst).toBe(4.13);
      expect(amounts.roundOff).toBe(-0.25);
      expect(amounts.total).toBe(178);
    });
  });

  describe('prices that already include GST', () => {
    const gstInside: AmountSettings = {
      ...OFF,
      gstEnabled: true,
      gstPercent: 5,
      pricesIncludeGst: true,
    };

    it('keeps the total and shows the GST that is inside it', () => {
      // 65 contains 5% GST: taxable 61.90, GST 3.10 split as 1.55 + 1.55.
      const amounts = calculateAmounts(65, 0, gstInside);

      expect(amounts.gst).toEqual({
        percent: 5,
        pricesIncludeGst: true,
        taxableAmount: 61.9,
        cgst: 1.55,
        sgst: 1.55,
      });
      expect(amounts.roundOff).toBe(0);
      expect(amounts.total).toBe(65);
    });

    it('takes the GST out of the items only and adds the order type charge untaxed', () => {
      // 165 contains 5% GST: taxable 157.14, GST 7.86 split as 3.93 + 3.93. Then the 5 charge: total 170.
      const amounts = calculateAmounts(165, 5, gstInside);

      expect(amounts.gst?.taxableAmount).toBe(157.14);
      expect(amounts.gst?.cgst).toBe(3.93);
      expect(amounts.gst?.sgst).toBe(3.93);
      expect(amounts.total).toBe(170);
    });
  });

  it('treats a rate of 0 as switched off', () => {
    const amounts = calculateAmounts(100, 0, { ...OFF, gstEnabled: true, gstPercent: 0 });
    expect(amounts.gst).toBeNull();
    expect(amounts.total).toBe(100);
  });
});

describe('formatPercent', () => {
  it('drops useless zeros', () => {
    expect(formatPercent(2.5)).toBe('2.5');
    expect(formatPercent(9)).toBe('9');
    expect(formatPercent(14 / 2)).toBe('7');
    expect(formatPercent(2.5 + 0.001)).toBe('2.5');
  });
});
