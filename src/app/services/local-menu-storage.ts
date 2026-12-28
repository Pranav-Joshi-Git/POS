import { Injectable } from '@angular/core';
import { MenuItem } from '../models/menu-item.model';
import { MenuStorage } from './menu-storage';

const ITEMS_KEY = 'crunchx-menu';
const CATEGORIES_KEY = 'crunchx-menu-categories';

// Stores the menu in this browser (localStorage). Used while building the app, before Firebase.
@Injectable()
export class LocalMenuStorage extends MenuStorage {
  async getItems(): Promise<MenuItem[]> {
    return this.readList<MenuItem>(ITEMS_KEY);
  }

  async saveItem(item: MenuItem): Promise<void> {
    const items = await this.getItems();
    const position = items.findIndex((existing) => existing.id === item.id);

    if (position >= 0) {
      items[position] = item;
    } else {
      items.push(item);
    }
    this.writeList(ITEMS_KEY, items);
  }

  async deleteItem(itemId: string): Promise<void> {
    const items = await this.getItems();
    this.writeList(
      ITEMS_KEY,
      items.filter((item) => item.id !== itemId),
    );
  }

  async replaceAllItems(items: MenuItem[]): Promise<void> {
    this.writeList(ITEMS_KEY, items);
  }

  async getCategories(): Promise<string[]> {
    return this.readList<string>(CATEGORIES_KEY);
  }

  async saveCategories(categories: string[]): Promise<void> {
    this.writeList(CATEGORIES_KEY, categories);
  }

  // Reads a saved list from the browser. Returns an empty list if nothing is saved yet.
  private readList<T>(key: string): T[] {
    const savedText = localStorage.getItem(key);
    if (!savedText) {
      return [];
    }
    return JSON.parse(savedText) as T[];
  }

  // Writes a whole list to the browser.
  private writeList(key: string, list: unknown[]): void {
    localStorage.setItem(key, JSON.stringify(list));
  }
}
