import { Component, inject, signal } from '@angular/core';
import { ChangeArea, ChangeLogEntry } from '../../models/change-log.model';
import { ChangeLogService } from '../../services/change-log.service';
import { formatIstDate, formatIstTime } from '../../utils/ist-date';

// The "History" tab of Settings: who changed Settings, the menu or the categories, when, and what.
@Component({
  selector: 'app-change-history',
  templateUrl: './change-history.html',
})
export class ChangeHistory {
  private readonly changeLog = inject(ChangeLogService);

  protected readonly entries = signal<ChangeLogEntry[]>([]);
  protected readonly isLoading = signal(true);
  protected readonly errorMessage = signal('');

  constructor() {
    void this.load();
  }

  // Reads the newest entries from the change log.
  protected async load(): Promise<void> {
    this.isLoading.set(true);
    this.errorMessage.set('');
    try {
      this.entries.set(await this.changeLog.getRecentEntries());
    } catch (error) {
      this.errorMessage.set(
        error instanceof Error ? error.message : 'Could not load the change history.',
      );
    } finally {
      this.isLoading.set(false);
    }
  }

  // The time of a change in India time, e.g. "29-Dec-2026, 07:12 PM".
  protected getWhen(entry: ChangeLogEntry): string {
    const date = new Date(entry.changedAt);
    return `${formatIstDate(date)}, ${formatIstTime(date)}`;
  }

  // The small label before the summary.
  protected getAreaLabel(area: ChangeArea): string {
    if (area === 'settings') {
      return 'Settings';
    }
    return area === 'menu' ? 'Menu' : 'Categories';
  }
}
