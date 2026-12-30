import { formatIstDate, formatIstTime, getIstIsoDate, getIstIsoDateTime } from './ist-date';

// 8:30 PM UTC on 27 Dec is 2:00 AM on 28 Dec in India (UTC+5:30), so the day is different.
const LATE_NIGHT_UTC = new Date('2026-12-27T20:30:00.000Z');

describe('IST date helpers', () => {
  it('gives the IST day, even when it differs from the UTC day', () => {
    expect(getIstIsoDate(LATE_NIGHT_UTC)).toBe('2026-12-28');
  });

  it('formats the date for printing', () => {
    expect(formatIstDate(LATE_NIGHT_UTC)).toBe('28-Dec-2026');
  });

  it('formats the time with a normal space and AM/PM', () => {
    expect(formatIstTime(LATE_NIGHT_UTC)).toBe('02:00 AM');
    expect(formatIstTime(new Date('2026-12-28T09:05:00.000Z'))).toBe('02:35 PM');
  });
});

describe('getIstIsoDateTime', () => {
  it('writes the exact India time with the +05:30 offset', () => {
    expect(getIstIsoDateTime(new Date('2026-12-30T06:24:30.917Z'))).toBe(
      '2026-12-30T11:54:30+05:30',
    );
  });

  it('uses 00 for midnight, not 24', () => {
    expect(getIstIsoDateTime(new Date('2026-12-29T18:30:00Z'))).toBe('2026-12-30T00:00:00+05:30');
  });
});
