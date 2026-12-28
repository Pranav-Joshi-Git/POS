import { buildMonthCells, toIsoDate } from './calendar-days';

describe('calendar days', () => {
  it('writes a date with leading zeros', () => {
    expect(toIsoDate(2026, 0, 5)).toBe('2026-01-05');
    expect(toIsoDate(2026, 11, 28)).toBe('2026-12-28');
  });

  it('puts empty squares before the 1st (December 2026 starts on a Tuesday)', () => {
    const cells = buildMonthCells(2026, 11);

    expect(cells.slice(0, 3)).toEqual([null, null, '2026-12-01']);
    expect(cells).toHaveLength(2 + 31);
    expect(cells[cells.length - 1]).toBe('2026-12-31');
  });

  it('has no empty squares when the month starts on a Sunday (November 2026)', () => {
    const cells = buildMonthCells(2026, 10);

    expect(cells[0]).toBe('2026-11-01');
    expect(cells).toHaveLength(30);
  });

  it('knows a leap year (February 2028 has 29 days)', () => {
    const cells = buildMonthCells(2028, 1).filter((cell) => cell !== null);
    expect(cells).toHaveLength(29);
  });
});
