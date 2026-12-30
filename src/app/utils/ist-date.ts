import { QUOTA_TIME_ZONE } from '../data/firebase-limits';

// Date and time helpers that always use Indian Standard Time, whatever timezone the device is set to.
const IST_TIME_ZONE = 'Asia/Kolkata';

// The day in IST as "YYYY-MM-DD" (used to group orders by day), e.g. "2026-12-28".
export function getIstIsoDate(date: Date): string {
  // The "en-CA" language happens to write dates as YYYY-MM-DD.
  return new Intl.DateTimeFormat('en-CA', { timeZone: IST_TIME_ZONE }).format(date);
}

// The exact time in IST as an ISO text with the India offset, e.g. "2026-12-28T14:05:09+05:30".
export function getIstIsoDateTime(date: Date): string {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: IST_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  });

  const pieces: Record<string, string> = {};
  for (const part of formatter.formatToParts(date)) {
    pieces[part.type] = part.value;
  }
  return `${pieces['year']}-${pieces['month']}-${pieces['day']}T${pieces['hour']}:${pieces['minute']}:${pieces['second']}+05:30`;
}

// The date for printing, e.g. "28-Dec-2026".
export function formatIstDate(date: Date): string {
  const parts = getIstParts(date);
  return `${parts['day']}-${parts['month']}-${parts['year']}`;
}

// The time for printing, e.g. "02:05 PM".
export function formatIstTime(date: Date): string {
  const parts = getIstParts(date);
  return `${parts['hour']}:${parts['minute']} ${parts['dayPeriod']}`;
}

// Splits a date into named pieces (day, month, year, hour, minute, dayPeriod) in IST.
function getIstParts(date: Date): Record<string, string> {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: IST_TIME_ZONE,
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });

  const pieces: Record<string, string> = {};
  for (const part of formatter.formatToParts(date)) {
    pieces[part.type] = part.value;
  }
  return pieces;
}

// The day as Firebase counts it for its free daily limits, e.g. "2026-12-28".
// Firebase's day starts at midnight in the US Pacific timezone, which is about 1:30 PM in India.
export function getQuotaDay(date: Date): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: QUOTA_TIME_ZONE }).format(date);
}
