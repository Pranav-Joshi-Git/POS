import { Injectable, inject } from '@angular/core';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  setDoc,
  writeBatch,
} from 'firebase/firestore';
import { MenuItem } from '../models/menu-item.model';
import { firestore } from './firebase-app';
import { MenuStorage } from './menu-storage';
import { OutletSession } from './outlet-session';
import { ReadCounterService } from './read-counter.service';
import { runDatabaseCall } from '../utils/database-error';

// Firestore allows at most 500 changes in one batch; we stay below that.
const MAX_CHANGES_PER_BATCH = 400;

// Keeps the menu in Firestore: one document per item in outlets/{outletId}/menu,
// and the category names in outlets/{outletId}/settings/categories.
@Injectable()
export class FirestoreMenuStorage extends MenuStorage {
  private readonly outletSession = inject(OutletSession);
  private readonly readCounter = inject(ReadCounterService);

  async getItems(): Promise<MenuItem[]> {
    return runDatabaseCall(async () => {
      const snapshot = await getDocs(await this.itemsCollection());
      this.readCounter.addRequest(snapshot.size);
      return snapshot.docs.map((itemDocument) => itemDocument.data() as MenuItem);
    });
  }

  async saveItem(item: MenuItem): Promise<void> {
    await runDatabaseCall(async () => {
      const items = await this.itemsCollection();
      await setDoc(doc(items, item.id), item);
    });
  }

  async deleteItem(itemId: string): Promise<void> {
    await runDatabaseCall(async () => {
      const items = await this.itemsCollection();
      await deleteDoc(doc(items, itemId));
    });
  }

  async replaceAllItems(newItems: MenuItem[]): Promise<void> {
    await runDatabaseCall(() => this.replaceItems(newItems));
  }

  async getCategories(): Promise<string[]> {
    return runDatabaseCall(async () => {
      const snapshot = await getDoc(await this.categoriesDocument());
      this.readCounter.addRequest(1);
      if (!snapshot.exists()) {
        return [];
      }
      return (snapshot.data()['names'] as string[] | undefined) ?? [];
    });
  }

  async saveCategories(categories: string[]): Promise<void> {
    await runDatabaseCall(async () =>
      setDoc(await this.categoriesDocument(), { names: categories }),
    );
  }

  // Saves the new list of items and deletes the ones that are no longer on the menu.
  private async replaceItems(newItems: MenuItem[]): Promise<void> {
    const items = await this.itemsCollection();
    const savedItems = await getDocs(items);
    this.readCounter.addRequest(savedItems.size);
    const newIds = new Set(newItems.map((item) => item.id));

    // Delete the items that are no longer on the menu, then save all the new ones.
    const changes: ((batch: ReturnType<typeof writeBatch>) => void)[] = [];
    for (const savedItem of savedItems.docs) {
      if (!newIds.has(savedItem.id)) {
        changes.push((batch) => batch.delete(savedItem.ref));
      }
    }
    for (const item of newItems) {
      changes.push((batch) => batch.set(doc(items, item.id), item));
    }

    for (let start = 0; start < changes.length; start += MAX_CHANGES_PER_BATCH) {
      const batch = writeBatch(firestore);
      for (const change of changes.slice(start, start + MAX_CHANGES_PER_BATCH)) {
        change(batch);
      }
      await batch.commit();
    }
  }

  private async itemsCollection() {
    const outletId = await this.outletSession.whenKnown();
    return collection(firestore, 'outlets', outletId, 'menu');
  }

  private async categoriesDocument() {
    const outletId = await this.outletSession.whenKnown();
    return doc(firestore, 'outlets', outletId, 'settings', 'categories');
  }
}
