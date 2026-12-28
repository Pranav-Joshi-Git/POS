import {
  addDaysToIsoDate,
  countDaysInRange,
  getFirstDayOfMonth,
  getRangeError,
  listDaysInRange,
} from './date-range';

const MAX_DAYS = 31;

describe('date range helpers', () => {
  it('moves a day forward and back across month and year ends', () => {
    expect(addDaysToIsoDate('2026-12-28', 1)).toBe('2026-12-29');
    expect(addDaysToIsoDate('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDaysToIsoDate('2026-03-01', -1)).toBe('2026-02-28');
    expect(addDaysToIsoDate('2028-03-01', -1)).toBe('2028-02-29');
  });

  it('finds the first day of the month', () => {
    expect(getFirstDayOfMonth('2026-12-28')).toBe('2026-12-01');
  });

  it('counts both the first and the last day', () => {
    expect(countDaysInRange('2026-12-28', '2026-12-28')).toBe(1);
    expect(countDaysInRange('2026-12-22', '2026-12-28')).toBe(7);
    expect(countDaysInRange('2026-12-30', '2027-01-02')).toBe(4);
  });

  it('lists every day in order', () => {
    expect(listDaysInRange('2026-12-30', '2027-01-02')).toEqual([
      '2026-12-30',
      '2026-12-31',
      '2027-01-01',
      '2027-01-02',
    ]);
  });

  it('accepts a range of exactly the longest length and refuses a longer one', () => {
    const lastAllowedDay = addDaysToIsoDate('2026-12-01', MAX_DAYS - 1);
    expect(getRangeError('2026-12-01', lastAllowedDay, MAX_DAYS)).toBe('');
    expect(getRangeError('2026-12-01', addDaysToIsoDate(lastAllowedDay, 1), MAX_DAYS)).toContain(
      'at most',
    );
  });

  it('refuses an end date before the start date', () => {
    expect(getRangeError('2026-12-28', '2026-12-27', MAX_DAYS)).toContain('before');
  });

  it('uses the longest range given', () => {
    expect(getRangeError('2026-12-01', '2026-12-10', 10)).toBe('');
    expect(getRangeError('2026-12-01', '2026-12-11', 10)).toBe('Pick at most 10 days.');
  });
});
