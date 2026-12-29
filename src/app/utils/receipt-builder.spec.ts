import { DEFAULT_SETTINGS } from '../data/default-settings';
import { Order } from '../models/order.model';
import { Settings } from '../models/settings.model';
import { buildReceipt } from './receipt-builder';

// 2:00 AM on 28 Dec 2026 in India.
const CREATED_AT = '2026-12-27T20:30:00.000Z';

const RECEIPT_WIDTH = DEFAULT_SETTINGS.receiptWidth;

function makeOrder(overrides: Partial<Order> = {}): Order {
  return {
    id: '20261228-101',
    orderNumber: 101,
    isoDate: '2026-12-28',
    createdAt: CREATED_AT,
    orderType: 'takeaway',
    orderTypeName: 'Takeaway',
    paymentMode: 'upi',
    paymentModeName: 'UPI',
    lines: [
      { name: 'Classic CrunchX', quantity: 2, unitPrice: 65 },
      { name: 'Special Masala Chaas', quantity: 1, unitPrice: 35 },
    ],
    subtotal: 165,
    extraCharge: 5,
    total: 170,
    ...overrides,
  };
}

// The receipt split into lines (without the final empty piece after the last newline).
function getLines(order: Order, settings: Settings = DEFAULT_SETTINGS): string[] {
  const text = buildReceipt(order, settings);
  return text.slice(0, -1).split('\n');
}

describe('buildReceipt', () => {
  it('never makes a line longer than the paper width', () => {
    const order = makeOrder({
      lines: [
        {
          name: 'Spcl Combo 2: PeriPeri (Peri) with extra long name',
          quantity: 12,
          unitPrice: 159,
        },
      ],
    });
    const settings = {
      ...DEFAULT_SETTINGS,
      address: 'Shop 12, Some Long Market Road, Near The Big Temple, Pune 411001',
      receiptFooter: 'Thank you for visiting us, please come again very soon!',
    };

    for (const line of getLines(order, settings)) {
      expect(line.length).toBeLessThanOrEqual(RECEIPT_WIDTH);
    }
  });

  it('starts with the kitchen slip, which has quantities and no prices', () => {
    const lines = getLines(makeOrder());
    const tearIndex = lines.findIndex((line) => line.includes('TEAR HERE'));
    const kotLines = lines.slice(0, tearIndex);

    expect(kotLines.map((line) => line.trim())).toContain('** KITCHEN KOT **');
    expect(kotLines.map((line) => line.trim())).toContain('ORDER #101 [TAKEAWAY]');
    expect(kotLines.map((line) => line.trim())).toContain('28-Dec-2026 02:00 AM');
    expect(kotLines).toContain('2 x Classic CrunchX');
    expect(kotLines).toContain('1 x Special Masala Chaas');
    expect(kotLines.join('\n')).not.toContain('Rs.');
  });

  it('puts 5 empty lines before and 2 after the tear line', () => {
    const lines = getLines(makeOrder());
    const tearIndex = lines.findIndex((line) => line.includes('TEAR HERE'));

    expect(lines.slice(tearIndex - 5, tearIndex)).toEqual(['', '', '', '', '']);
    expect(lines[tearIndex - 6]).not.toBe('');
    expect(lines.slice(tearIndex + 1, tearIndex + 3)).toEqual(['', '']);
    expect(lines[tearIndex + 3]).not.toBe('');
  });

  it('prints the items on the bill with the amounts on the right', () => {
    const lines = getLines(makeOrder());

    expect(lines).toContain(
      '2x Classic CrunchX'.padEnd(RECEIPT_WIDTH - 'Rs.130'.length) + 'Rs.130',
    );
    expect(lines).toContain(
      '1x Special Masala Chaas'.padEnd(RECEIPT_WIDTH - 'Rs.35'.length) + 'Rs.35',
    );
  });

  describe('item descriptions', () => {
    const comboLine = {
      name: 'Classic Combo 1',
      quantity: 1,
      unitPrice: 100,
      description: 'Crunchx + Masala Chaas',
    };

    it('prints the description under the item on the kitchen slip and on the bill', () => {
      const order = makeOrder({ lines: [comboLine], subtotal: 100, extraCharge: 0, total: 100 });
      const lines = getLines(order);
      const descriptionLine = '    Crunchx + Masala Chaas';

      // Once in the kitchen slip, once in the bill.
      expect(lines.filter((line) => line === descriptionLine)).toHaveLength(2);
    });

    it('leaves it off the bill, but not off the kitchen slip, when the setting is off', () => {
      const order = makeOrder({ lines: [comboLine], subtotal: 100, extraCharge: 0, total: 100 });
      const lines = getLines(order, { ...DEFAULT_SETTINGS, printItemDescriptions: false });

      expect(lines.filter((line) => line.includes('Masala Chaas'))).toHaveLength(1);
    });

    it('wraps a long description and never goes past the paper width', () => {
      const longDescription = 'Classic CrunchX + Special Masala Chaas + Peri Peri Fries';
      const order = makeOrder({ lines: [{ ...comboLine, description: longDescription }] });
      for (const line of getLines(order)) {
        expect(line.length).toBeLessThanOrEqual(RECEIPT_WIDTH);
      }
    });
  });

  it('shows the order type charge and grand total', () => {
    const lines = getLines(makeOrder());

    expect(lines).toContain('Takeaway Charge'.padEnd(RECEIPT_WIDTH - 'Rs.5'.length) + 'Rs.5');
    expect(lines).toContain('GRAND TOTAL'.padEnd(RECEIPT_WIDTH - 'Rs.170'.length) + 'Rs.170');
  });

  it('leaves out the charge line when the order type has no charge', () => {
    const order = makeOrder({
      orderType: 'dine-in',
      orderTypeName: 'Dine-In',
      extraCharge: 0,
      total: 165,
    });
    const text = buildReceipt(order, DEFAULT_SETTINGS);

    expect(text).not.toContain('Charge');
    expect(text).toContain('[DINE-IN]');
    expect(text).toContain('Rs.165');
  });

  it('marks a voided order on the bill only', () => {
    const order = makeOrder({ voidedAt: '2026-12-27T21:00:00.000Z', voidReason: 'Wrong item' });
    const lines = getLines(order);
    const tearIndex = lines.findIndex((line) => line.includes('TEAR HERE'));

    expect(lines.slice(0, tearIndex).join('\n')).not.toContain('VOID');
    expect(lines.slice(tearIndex).join('\n')).toContain('*** VOID ***');
  });

  it('uses the names of any order type and payment mode, and never goes past the paper', () => {
    const order = makeOrder({
      orderType: 'delivery',
      orderTypeName: 'Home Delivery Within City',
      paymentMode: 'card',
      paymentModeName: 'Credit or Debit Card',
      extraCharge: 20,
      total: 185,
    });
    const lines = getLines(order);

    expect(lines.join('\n')).toContain('HOME DELIVERY');
    expect(lines.join('\n')).toContain('Payment: Credit or Debit Card');
    expect(
      lines.some((line) => line.startsWith('Home Delivery Within City') && line.endsWith('Rs.20')),
    ).toBe(true);
    for (const line of lines) {
      expect(line.length).toBeLessThanOrEqual(RECEIPT_WIDTH);
    }
  });

  it('shows the payment mode', () => {
    const cashOrder = makeOrder({ paymentMode: 'cash', paymentModeName: 'Cash' });
    expect(buildReceipt(cashOrder, DEFAULT_SETTINGS)).toContain('Payment: Cash');
    expect(buildReceipt(makeOrder(), DEFAULT_SETTINGS)).toContain('Payment: UPI');
  });

  it('prints the outlet details, and GSTIN and FSSAI only when filled in', () => {
    const withoutNumbers = buildReceipt(makeOrder(), DEFAULT_SETTINGS);
    expect(withoutNumbers).toContain('CRUNCHX');
    expect(withoutNumbers).toContain('By Ram Bhandaar');
    expect(withoutNumbers).not.toContain('GSTIN');
    expect(withoutNumbers).not.toContain('FSSAI');

    const withNumbers = buildReceipt(makeOrder(), {
      ...DEFAULT_SETTINGS,
      gstin: '27ABCDE1234F1Z5',
      fssaiNumber: '11522999000123',
    });
    expect(withNumbers).toContain('GSTIN: 27ABCDE1234F1Z5');
    expect(withNumbers).toContain('FSSAI: 11522999000123');
  });

  it('wraps a long item name under its first line', () => {
    const order = makeOrder({
      lines: [{ name: 'Spcl Combo 2: PeriPeri (Peri) Special', quantity: 1, unitPrice: 159 }],
    });
    const lines = getLines(order);

    // The name gets 22 characters (32 minus "1x ", "Rs.159" and one space), so it breaks after "PeriPeri".
    expect(lines).toContain('1x Spcl Combo 2: PeriPeri Rs.159');
    expect(lines).toContain('   (Peri) Special');
  });

  it('ends with the footer followed by 4 empty lines', () => {
    const text = buildReceipt(makeOrder(), DEFAULT_SETTINGS);

    expect(text.endsWith('Thank you! Visit again.\n\n\n\n\n')).toBe(true);
  });

  it('follows the receipt width in the settings', () => {
    const wide: Settings = { ...DEFAULT_SETTINGS, receiptWidth: 48 };
    const lines = getLines(makeOrder(), wide);
    expect(Math.max(...lines.map((line) => line.length))).toBe(48);
    expect(lines).toContain('-'.repeat(48));
    expect(lines.find((line) => line.includes('TEAR HERE'))?.length).toBe(48);
  });

  it('follows the blank-line settings', () => {
    const settings: Settings = { ...DEFAULT_SETTINGS, tearGapLines: 2, endBlankLines: 7 };
    const lines = getLines(makeOrder(), settings);
    const tearIndex = lines.findIndex((line) => line.includes('TEAR HERE'));
    expect(lines.slice(tearIndex - 2, tearIndex)).toEqual(['', '']);
    expect(lines[tearIndex - 3]).not.toBe('');
    expect(lines.slice(-7)).toEqual(new Array(7).fill(''));
    expect(lines[lines.length - 8]).not.toBe('');
  });

  describe('GST and round off', () => {
    // One bill line with the label on the left and the amount on the right.
    function billLine(label: string, amount: string): string {
      return label.padEnd(RECEIPT_WIDTH - amount.length) + amount;
    }

    it('shows the items before GST, CGST, SGST, the charge and round off when GST is added on top', () => {
      const order = makeOrder({
        gst: { percent: 5, pricesIncludeGst: false, taxableAmount: 165, cgst: 4.12, sgst: 4.13 },
        roundOff: -0.25,
        total: 178,
      });
      const lines = getLines(order);

      expect(lines).toContain(billLine('Items (before GST)', 'Rs.165'));
      expect(lines).toContain(billLine('Takeaway Charge', 'Rs.5'));
      expect(lines).toContain(billLine('CGST 2.5%', 'Rs.4.12'));
      expect(lines).toContain(billLine('SGST 2.5%', 'Rs.4.13'));
      expect(lines).toContain(billLine('Round off', 'Rs.-0.25'));
      expect(lines).toContain(billLine('GRAND TOTAL', 'Rs.178'));
    });

    it('shows the GST that is inside the price', () => {
      const order = makeOrder({
        orderType: 'dine-in',
        orderTypeName: 'Dine-In',
        extraCharge: 0,
        subtotal: 165,
        gst: { percent: 5, pricesIncludeGst: true, taxableAmount: 157.14, cgst: 3.93, sgst: 3.93 },
        total: 165,
      });
      const lines = getLines(order);

      expect(lines).toContain(billLine('2x Classic CrunchX', 'Rs.123.81'));
      expect(lines).toContain(billLine('Items (before GST)', 'Rs.157.14'));
      expect(lines).toContain(billLine('CGST 2.5%', 'Rs.3.93'));
      expect(lines).toContain(billLine('SGST 2.5%', 'Rs.3.93'));
      expect(lines.some((line) => line.startsWith('Round off'))).toBe(false);
      expect(lines).toContain(billLine('GRAND TOTAL', 'Rs.165'));
    });

    it('never goes past the paper width, even with every line shown', () => {
      const order = makeOrder({
        gst: { percent: 28, pricesIncludeGst: false, taxableAmount: 185.63, cgst: 25.99, sgst: 26 },
        roundOff: -0.62,
        total: 237,
      });
      for (const line of getLines(order)) {
        expect(line.length).toBeLessThanOrEqual(RECEIPT_WIDTH);
      }
    });
  });
});
