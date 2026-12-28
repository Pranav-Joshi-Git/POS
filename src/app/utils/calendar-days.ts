// One square of the calendar grid. Squares before the 1st of the month are empty (null).
export type CalendarCell = string | null;

// Makes a date text like "2026-12-28" from a year, a month (0 = January) and a day.
export function toIsoDate(year: number, month: number, day: number): string {
  const monthText = String(month + 1).padStart(2, '0');
  const dayText = String(day).padStart(2, '0');
  return `${year}-${monthText}-${dayText}`;
}

// Lists the squares of one month, week by week, starting on Sunday.
// Example: December 2026 starts on a Tuesday, so the list begins with 2 empty squares, then "2026-12-01".
export function buildMonthCells(year: number, month: number): CalendarCell[] {
  // UTC is used only to find the weekday and the month length, so the device timezone cannot change them.
  const weekdayOfFirst = new Date(Date.UTC(year, month, 1)).getUTCDay();
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();

  const cells: CalendarCell[] = [];
  for (let i = 0; i < weekdayOfFirst; i++) {
    cells.push(null);
  }
  for (let day = 1; day <= daysInMonth; day++) {
    cells.push(toIsoDate(year, month, day));
  }
  return cells;
}
