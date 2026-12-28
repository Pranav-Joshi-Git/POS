import { MenuItem } from '../models/menu-item.model';

// What the app needs from "somewhere that stores the menu".
// LocalMenuStorage keeps it in the browser; a Firestore version can replace it later
// without any screen changing. All methods are async because Firestore's are.
export abstract class MenuStorage {
  // Returns every menu item.
  abstract getItems(): Promise<MenuItem[]>;

  // Adds the item, or updates it if an item with the same id already exists.
  abstract saveItem(item: MenuItem): Promise<void>;

  // Removes the item with this id.
  abstract deleteItem(itemId: string): Promise<void>;

  // Throws away the current items and stores this list instead (used by import, rename/delete category, "Load default menu").
  abstract replaceAllItems(items: MenuItem[]): Promise<void>;

  // Returns the category names, in the order they should appear.
  abstract getCategories(): Promise<string[]>;

  // Stores the category names (the whole list, in order).
  abstract saveCategories(categories: string[]): Promise<void>;
}
