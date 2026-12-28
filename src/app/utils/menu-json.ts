import { MenuItem } from '../models/menu-item.model';
import { createId } from './create-id';
import { getCategoryNames } from './menu-categories';

// A menu read from a file: the category list plus the items.
export interface ParsedMenu {
  categories: string[];
  items: MenuItem[];
}

// Turns the text of an imported .json file into a menu.
// The file can be a plain list of items, or an object like { "categories": [...], "items": [...] }
// (the format Export produces). Throws an Error with a readable message if the file is not a valid menu.
export function parseMenuJson(text: string): ParsedMenu {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('This file is not valid JSON.');
  }

  const { rawItems, rawCategories } = splitFileContent(data);
  if (rawItems.length === 0) {
    throw new Error('The menu file has no items.');
  }

  const items = rawItems.map((entry, index) => parseMenuEntry(entry, index + 1));
  checkForDuplicateIds(items);

  const listedCategories = parseCategoryList(rawCategories);
  return { categories: getCategoryNames(items, listedCategories), items };
}

// Finds the list of items (and the optional list of categories) inside the file content.
function splitFileContent(data: unknown): { rawItems: unknown[]; rawCategories: unknown } {
  if (Array.isArray(data)) {
    return { rawItems: data, rawCategories: [] };
  }

  if (typeof data === 'object' && data !== null) {
    const record = data as Record<string, unknown>;
    if (Array.isArray(record['items'])) {
      return { rawItems: record['items'], rawCategories: record['categories'] ?? [] };
    }
  }

  throw new Error('The menu file must contain a list of items.');
}

// Checks the optional category list of the file: names only, no blanks, no repeats.
function parseCategoryList(rawCategories: unknown): string[] {
  if (!Array.isArray(rawCategories)) {
    throw new Error('"categories" must be a list of names.');
  }

  const names: string[] = [];
  for (const entry of rawCategories) {
    if (typeof entry !== 'string' || entry.trim() === '') {
      throw new Error('"categories" must be a list of names.');
    }
    if (!names.includes(entry.trim())) {
      names.push(entry.trim());
    }
  }
  return names;
}

// Checks one entry of the file and turns it into a MenuItem. `position` is 1-based, for error messages.
function parseMenuEntry(entry: unknown, position: number): MenuItem {
  if (typeof entry !== 'object' || entry === null) {
    throw new Error(`Item ${position} is not an object.`);
  }
  const record = entry as Record<string, unknown>;

  const name = record['name'];
  if (typeof name !== 'string' || name.trim() === '') {
    throw new Error(`Item ${position} needs a name.`);
  }

  const price = record['price'];
  if (typeof price !== 'number' || !Number.isInteger(price) || price < 0) {
    throw new Error(`Item ${position} ("${name}") needs a price in whole rupees.`);
  }

  // Category, description, availability and id are optional.
  const category = typeof record['category'] === 'string' ? record['category'].trim() : '';
  const description = typeof record['description'] === 'string' ? record['description'] : '';
  const available = typeof record['available'] === 'boolean' ? record['available'] : true;
  const id = typeof record['id'] === 'string' && record['id'] !== '' ? record['id'] : createId();

  return { id, category, name: name.trim(), description, price, available };
}

// Two items with the same id would overwrite each other, so reject the file.
function checkForDuplicateIds(items: MenuItem[]): void {
  const seenIds = new Set<string>();
  for (const item of items) {
    if (seenIds.has(item.id)) {
      throw new Error(`Two items share the id "${item.id}".`);
    }
    seenIds.add(item.id);
  }
}
