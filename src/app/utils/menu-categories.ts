import { MenuItem } from '../models/menu-item.model';

// Builds a category list: starts with the given names, then adds any category used by an item
// that is not in the list yet. Items with no category ('') are ignored.
export function getCategoryNames(items: MenuItem[], startingNames: string[] = []): string[] {
  const names = [...startingNames];
  for (const item of items) {
    if (item.category !== '' && !names.includes(item.category)) {
      names.push(item.category);
    }
  }
  return names;
}
