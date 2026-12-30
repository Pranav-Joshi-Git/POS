import { Injectable, inject, signal } from '@angular/core';
import { MenuItem } from '../models/menu-item.model';
import { DEFAULT_MENU } from '../data/default-menu';
import {
  describeCategoryAdded,
  describeCategoryDeleted,
  describeCategoryMoved,
  describeCategoryRenamed,
  describeItemChange,
  describeMenuReplaced,
} from '../utils/change-log';
import { getCategoryNames } from '../utils/menu-categories';
import { ChangeLogService } from './change-log.service';
import { MenuStorage } from './menu-storage';

// Gives the rest of the app the menu items and categories, and lets screens change them.
// Everything is loaded from MenuStorage once, kept in memory, and every change is saved back to storage.
@Injectable({ providedIn: 'root' })
export class MenuService {
  private readonly storage = inject(MenuStorage);
  private readonly changeLog = inject(ChangeLogService);

  readonly items = signal<MenuItem[]>([]);
  readonly categories = signal<string[]>([]); // names, in the order shown on the billing screen
  readonly isLoaded = signal(false); // false until the first load from storage has finished
  readonly loadError = signal(''); // says why the load failed (empty when it did not)

  constructor() {
    void this.loadMenu();
  }

  // Adds a new item, or updates the item with the same id.
  async saveItem(item: MenuItem): Promise<void> {
    const oldItem = this.items().find((existing) => existing.id === item.id) ?? null;
    await this.storage.saveItem(item);

    if (oldItem) {
      this.items.update((items) =>
        items.map((existing) => (existing.id === item.id ? item : existing)),
      );
    } else {
      this.items.update((items) => [...items, item]);
    }
    await this.changeLog.record(describeItemChange(oldItem, item));
  }

  // Deletes an item from the menu.
  async deleteItem(itemId: string): Promise<void> {
    const oldItem = this.items().find((item) => item.id === itemId) ?? null;
    await this.storage.deleteItem(itemId);
    this.items.update((items) => items.filter((item) => item.id !== itemId));
    await this.changeLog.record(describeItemChange(oldItem, null));
  }

  // Adds a new category at the end of the list.
  async addCategory(name: string): Promise<void> {
    const newName = name.trim();
    this.checkCategoryName(newName);

    const updatedCategories = [...this.categories(), newName];
    await this.storage.saveCategories(updatedCategories);
    this.categories.set(updatedCategories);
    await this.changeLog.record(describeCategoryAdded(newName));
  }

  // Moves a category one place up (-1) or down (1) in the list. The billing screen shows them in this
  // order. Does nothing at the ends of the list.
  async moveCategory(name: string, direction: number): Promise<void> {
    const updatedCategories = [...this.categories()];
    const index = updatedCategories.indexOf(name);
    const newIndex = index + direction;
    if (index === -1 || newIndex < 0 || newIndex >= updatedCategories.length) {
      return;
    }

    updatedCategories[index] = updatedCategories[newIndex];
    updatedCategories[newIndex] = name;
    const oldCategories = this.categories();
    await this.storage.saveCategories(updatedCategories);
    this.categories.set(updatedCategories);
    await this.changeLog.record(describeCategoryMoved(name, oldCategories, updatedCategories));
  }

  // Renames a category, and moves all its items to the new name.
  async renameCategory(oldName: string, name: string): Promise<void> {
    const newName = name.trim();
    if (newName === oldName) {
      return;
    }
    this.checkCategoryName(newName, oldName);

    const updatedCategories = this.categories().map((category) =>
      category === oldName ? newName : category,
    );
    const updatedItems = this.items().map((item) =>
      item.category === oldName ? { ...item, category: newName } : item,
    );
    await this.saveCategoriesAndItems(updatedCategories, updatedItems);
    const movedCount = updatedItems.filter((item) => item.category === newName).length;
    await this.changeLog.record(describeCategoryRenamed(oldName, newName, movedCount));
  }

  // Deletes a category. Its items are kept but have no category (they still show under "All").
  async deleteCategory(name: string): Promise<void> {
    const updatedCategories = this.categories().filter((category) => category !== name);
    const itemsOfCategory = this.items().filter((item) => item.category === name);
    const updatedItems = this.items().map((item) =>
      item.category === name ? { ...item, category: '' } : item,
    );
    await this.saveCategoriesAndItems(updatedCategories, updatedItems);
    await this.changeLog.record(describeCategoryDeleted(name, itemsOfCategory.length));
  }

  // Replaces the whole menu (used by import and "Load default menu").
  async replaceMenu(items: MenuItem[], categories: string[]): Promise<void> {
    const before = { items: this.items().length, categories: this.categories().length };
    await this.saveCategoriesAndItems(categories, items);
    const after = { items: items.length, categories: categories.length };
    await this.changeLog.record(describeMenuReplaced(before, after));
  }

  // Fills an empty menu with the starting CrunchX menu.
  async loadDefaultMenu(): Promise<void> {
    await this.replaceMenu(DEFAULT_MENU, getCategoryNames(DEFAULT_MENU));
  }

  // Reads the saved items and categories from storage into memory.
  async loadMenu(): Promise<void> {
    try {
      const items = await this.storage.getItems();
      const savedCategories = await this.storage.getCategories();

      // Any category used by an item but missing from the saved list is added to it.
      this.items.set(items);
      this.categories.set(getCategoryNames(items, savedCategories));
      this.isLoaded.set(true);
      this.loadError.set('');
    } catch (error) {
      this.loadError.set(error instanceof Error ? error.message : 'Could not load the menu.');
    }
  }

  // Saves both lists to storage, then updates what the screens see.
  private async saveCategoriesAndItems(categories: string[], items: MenuItem[]): Promise<void> {
    await this.storage.saveCategories(categories);
    await this.storage.replaceAllItems(items);
    this.categories.set(categories);
    this.items.set(items);
  }

  // Throws an Error if the name is empty or already used by another category (ignoring upper/lower case).
  // `nameBeingRenamed` is skipped in the check, so a category can be renamed to change only its capitals.
  private checkCategoryName(name: string, nameBeingRenamed?: string): void {
    if (name === '') {
      throw new Error('Enter a category name.');
    }

    const clash = this.categories().find(
      (category) => category !== nameBeingRenamed && category.toLowerCase() === name.toLowerCase(),
    );
    if (clash) {
      throw new Error(`A category named "${clash}" already exists.`);
    }
  }
}
