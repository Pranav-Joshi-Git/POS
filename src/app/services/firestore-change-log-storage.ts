import { Injectable, inject } from '@angular/core';
import { collection, doc, getDocs, limit, orderBy, query, setDoc } from 'firebase/firestore';
import { ChangeLogEntry } from '../models/change-log.model';
import { runDatabaseCall } from '../utils/database-error';
import { ChangeLogStorage } from './change-log-storage';
import { firestore } from './firebase-app';
import { OutletSession } from './outlet-session';
import { ReadCounterService } from './read-counter.service';

// Keeps the change log in Firestore: one document per change in outlets/{outletId}/changeLog.
@Injectable()
export class FirestoreChangeLogStorage extends ChangeLogStorage {
  private readonly outletSession = inject(OutletSession);
  private readonly readCounter = inject(ReadCounterService);

  async addEntry(entry: ChangeLogEntry): Promise<void> {
    await runDatabaseCall(async () => {
      const entries = await this.entriesCollection();
      await setDoc(doc(entries, entry.id), entry);
    });
  }

  async getRecentEntries(maxEntries: number): Promise<ChangeLogEntry[]> {
    return runDatabaseCall(async () => {
      const entries = await this.entriesCollection();
      const newestFirst = query(entries, orderBy('changedAt', 'desc'), limit(maxEntries));
      const snapshot = await getDocs(newestFirst);
      this.readCounter.addRequest(snapshot.size);
      return snapshot.docs.map((entryDocument) => entryDocument.data() as ChangeLogEntry);
    });
  }

  private async entriesCollection() {
    const outletId = await this.outletSession.whenKnown();
    return collection(firestore, 'outlets', outletId, 'changeLog');
  }
}
