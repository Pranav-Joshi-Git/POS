import { Injectable, inject } from '@angular/core';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { Settings } from '../models/settings.model';
import { runDatabaseCall } from '../utils/database-error';
import { firestore } from './firebase-app';
import { OutletSession } from './outlet-session';
import { ReadCounterService } from './read-counter.service';
import { SettingsStorage } from './settings-storage';

// Keeps the settings in Firestore, in the document outlets/{outletId}/settings/general.
@Injectable()
export class FirestoreSettingsStorage extends SettingsStorage {
  private readonly outletSession = inject(OutletSession);
  private readonly readCounter = inject(ReadCounterService);

  async getSettings(): Promise<Settings | null> {
    return runDatabaseCall(async () => {
      const snapshot = await getDoc(await this.settingsDocument());
      this.readCounter.addRequest(1);
      if (!snapshot.exists()) {
        return null;
      }
      return snapshot.data() as Settings;
    });
  }

  async saveSettings(settings: Settings): Promise<void> {
    await runDatabaseCall(async () => setDoc(await this.settingsDocument(), settings));
  }

  private async settingsDocument() {
    const outletId = await this.outletSession.whenKnown();
    return doc(firestore, 'outlets', outletId, 'settings', 'general');
  }
}
