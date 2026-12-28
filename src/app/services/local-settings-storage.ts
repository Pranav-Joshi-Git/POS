import { Injectable } from '@angular/core';
import { Settings } from '../models/settings.model';
import { SettingsStorage } from './settings-storage';

const STORAGE_KEY = 'crunchx-settings';

// Stores the settings in this browser (localStorage). Used while building the app, before Firebase.
@Injectable()
export class LocalSettingsStorage extends SettingsStorage {
  async getSettings(): Promise<Settings | null> {
    const savedText = localStorage.getItem(STORAGE_KEY);
    if (!savedText) {
      return null;
    }
    return JSON.parse(savedText) as Settings;
  }

  async saveSettings(settings: Settings): Promise<void> {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  }
}
