// Helpers for working with day ranges. Days are texts like "2026-12-28".
// UTC is used only to count days, so the device timezone cannot change the result.

const MILLISECONDS_IN_A_DAY = 24 * 60 * 60 * 1000;

// Turns "2026-12-28" into a Date at midnight UTC.
function toUtcDate(isoDate: string): Date {
  const [year, month, day] = isoDate.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

// Turns a Date back into "2026-12-28".
function toIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

// Moves a day forward (or back, with a negative number). Example: ("2026-12-31", 1) gives "2027-01-01".
export function addDaysToIsoDate(isoDate: string, days: number): string {
  const date = toUtcDate(isoDate);
  date.setUTCDate(date.getUTCDate() + days);
  return toIsoDate(date);
}

// The first day of the month the day is in. Example: "2026-12-28" gives "2026-12-01".
export function getFirstDayOfMonth(isoDate: string): string {
  return `${isoDate.slice(0, 7)}-01`;
}

// How many days are in the range, counting both the first and the last day.
export function countDaysInRange(fromIsoDate: string, toIsoDate: string): number {
  const difference = toUtcDate(toIsoDate).getTime() - toUtcDate(fromIsoDate).getTime();
  return Math.round(difference / MILLISECONDS_IN_A_DAY) + 1;
}

// Every day of the range, in order, including the first and the last.
export function listDaysInRange(fromIsoDate: string, toIsoDate: string): string[] {
  const days: string[] = [];
  const dayCount = countDaysInRange(fromIsoDate, toIsoDate);
  for (let i = 0; i < dayCount; i++) {
    days.push(addDaysToIsoDate(fromIsoDate, i));
  }
  return days;
}

// Says what is wrong with a range, or returns an empty text when it is fine.
// `maxDays` is the longest range allowed (a Settings value); it keeps the number of reads small.
export function getRangeError(fromIsoDate: string, toIsoDate: string, maxDays: number): string {
  if (toIsoDate < fromIsoDate) {
    return 'The end date is before the start date.';
  }
  if (countDaysInRange(fromIsoDate, toIsoDate) > maxDays) {
    return `Pick at most ${maxDays} days.`;
  }
  return '';
}
