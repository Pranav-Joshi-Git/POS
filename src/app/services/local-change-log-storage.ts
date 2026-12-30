import { Injectable } from '@angular/core';
import { ChangeLogEntry } from '../models/change-log.model';
import { ChangeLogStorage } from './change-log-storage';

// Keeps the change log in memory. Used by the unit tests only.
@Injectable()
export class LocalChangeLogStorage extends ChangeLogStorage {
  private entries: ChangeLogEntry[] = [];

  async addEntry(entry: ChangeLogEntry): Promise<void> {
    this.entries.push(entry);
  }

  async getRecentEntries(maxEntries: number): Promise<ChangeLogEntry[]> {
    const newestFirst = [...this.entries].sort((a, b) => b.changedAt.localeCompare(a.changedAt));
    return newestFirst.slice(0, maxEntries);
  }
}
