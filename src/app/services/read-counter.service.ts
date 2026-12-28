import { Injectable, signal } from '@angular/core';
import { FREE_DAILY_READS } from '../data/firebase-limits';
import { getQuotaDay } from '../utils/ist-date';

const STORAGE_KEY = 'crunchx-reads';

// What is kept in the browser: the day and the reads counted on it.
interface SavedCount {
  day: string;
  count: number;
}

// Counts the database reads made from this device today, so the app can warn before the free daily
// limit is used up. It only sees this device's reads, so it is an estimate: other devices add more.
@Injectable({ providedIn: 'root' })
export class ReadCounterService {
  readonly readsToday = signal(this.loadTodaysCount());

  readonly limit = FREE_DAILY_READS;

  // Call after every read. A request that returns nothing still costs one read, and the
  // security rules look up the person's record once per request, which is one more.
  addRequest(documentCount: number): void {
    const reads = Math.max(documentCount, 1) + 1;
    const total = this.loadTodaysCount() + reads;
    this.readsToday.set(total);
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ day: getQuotaDay(new Date()), count: total }),
    );
  }

  // The saved count, or 0 if nothing is saved or it is from an earlier day.
  private loadTodaysCount(): number {
    const savedText = localStorage.getItem(STORAGE_KEY);
    if (!savedText) {
      return 0;
    }
    const saved = JSON.parse(savedText) as SavedCount;
    return saved.day === getQuotaDay(new Date()) ? saved.count : 0;
  }
}
