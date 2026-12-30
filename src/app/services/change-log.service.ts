import { Injectable, Injector, inject } from '@angular/core';
import { ChangeDraft, ChangeLogEntry } from '../models/change-log.model';
import { buildChangeEntry } from '../utils/change-log';
import { AuthService } from './auth.service';
import { ChangeLogStorage } from './change-log-storage';

// How many entries the history list asks for.
const HISTORY_SIZE = 100;

// Writes a line to the change log after the owner changes something, and reads the log back for the
// history list. Settings and menu changes are logged by SettingsService and MenuService.
@Injectable({ providedIn: 'root' })
export class ChangeLogService {
  private readonly storage = inject(ChangeLogStorage);
  // AuthService needs SettingsService, which needs this service, so AuthService is looked up
  // only when a change is logged (not when this service is created).
  private readonly injector = inject(Injector);

  // Logs one change. Does nothing when `draft` is null (nothing really changed).
  // If the log cannot be written the change itself is already saved, so the error says so.
  async record(draft: ChangeDraft | null): Promise<void> {
    if (draft === null || draft.changes.length === 0) {
      return;
    }

    const changedBy = this.injector.get(AuthService).user()?.email ?? 'unknown';
    const entry = buildChangeEntry(draft, changedBy, new Date());
    try {
      await this.storage.addEntry(entry);
    } catch (error) {
      const reason = error instanceof Error ? error.message : 'Unknown error.';
      throw new Error(`The change was saved, but writing it to the change log failed. ${reason}`);
    }
  }

  // The newest changes first, for the history list.
  getRecentEntries(): Promise<ChangeLogEntry[]> {
    return this.storage.getRecentEntries(HISTORY_SIZE);
  }
}
