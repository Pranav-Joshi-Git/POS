import { Injectable, computed, inject, signal } from '@angular/core';
import { DEFAULT_SETTINGS } from '../data/default-settings';
import { Settings } from '../models/settings.model';
import { describeSettingsChange } from '../utils/change-log';
import { mergeSettings } from '../utils/merge-settings';
import { ChangeLogService } from './change-log.service';
import { SettingsStorage } from './settings-storage';

// Gives the rest of the app the outlet settings (payment modes, order types, outlet name, receipt text, ...)
// and lets the Settings screen change them. Loaded from SettingsStorage once, kept in memory,
// and saved back whenever they change.
@Injectable({ providedIn: 'root' })
export class SettingsService {
  private readonly storage = inject(SettingsStorage);
  private readonly changeLog = inject(ChangeLogService);

  readonly settings = signal<Settings>(DEFAULT_SETTINGS);
  readonly isLoaded = signal(false); // false until the first load from storage has finished
  readonly loadError = signal(''); // says why the load failed (empty when it did not)

  // The payment modes and order types shown at the counter (switched-off ones are left out).
  readonly activePaymentModes = computed(() =>
    this.settings().paymentModes.filter((paymentMode) => paymentMode.isActive),
  );
  readonly activeOrderTypes = computed(() =>
    this.settings().orderTypes.filter((orderType) => orderType.isActive),
  );

  constructor() {
    void this.loadSettings();
  }

  // Saves new settings and makes the rest of the app use them straight away.
  // What changed, who changed it and when is added to the change log.
  async saveSettings(settings: Settings): Promise<void> {
    const oldSettings = this.settings();
    await this.storage.saveSettings(settings);
    this.settings.set(settings);
    await this.changeLog.record(describeSettingsChange(oldSettings, settings));
  }

  // Reads the saved settings from storage. Anything missing (for example a setting added in a
  // later version of the app) falls back to its default value.
  async loadSettings(): Promise<void> {
    try {
      const savedSettings = await this.storage.getSettings();
      this.settings.set(mergeSettings(savedSettings));
      this.isLoaded.set(true);
      this.loadError.set('');
    } catch (error) {
      this.loadError.set(error instanceof Error ? error.message : 'Could not load the settings.');
    }
  }
}
