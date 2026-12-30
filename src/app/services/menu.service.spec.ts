import { TestBed } from '@angular/core/testing';
import { MenuItem } from '../models/menu-item.model';
import { AuthStorage } from './auth-storage';
import { ChangeLogStorage } from './change-log-storage';
import { LocalAuthStorage } from './local-auth-storage';
import { LocalChangeLogStorage } from './local-change-log-storage';
import { LocalMenuStorage } from './local-menu-storage';
import { LocalSettingsStorage } from './local-settings-storage';
import { MenuStorage } from './menu-storage';
import { SettingsStorage } from './settings-storage';
import { MenuService } from './menu.service';

function makeItem(id: string, category: string): MenuItem {
  return { id, category, name: `Item ${id}`, description: '', price: 50, available: true };
}

// The change log of the service created by createService, so the tests can look at it.
let changeLogStorage: LocalChangeLogStorage;

// Creates a MenuService that starts with the given saved items and categories.
async function createService(items: MenuItem[], categories: string[]): Promise<MenuService> {
  localStorage.clear();
  const storage = new LocalMenuStorage();
  await storage.replaceAllItems(items);
  await storage.saveCategories(categories);

  TestBed.resetTestingModule();
  changeLogStorage = new LocalChangeLogStorage();
  TestBed.configureTestingModule({
    providers: [
      { provide: MenuStorage, useValue: storage },
      { provide: ChangeLogStorage, useValue: changeLogStorage },
      { provide: AuthStorage, useValue: new LocalAuthStorage() },
      { provide: SettingsStorage, useValue: new LocalSettingsStorage() },
    ],
  });
  const service = TestBed.inject(MenuService);
  await vi.waitFor(() => expect(service.isLoaded()).toBe(true));
  return service;
}

describe('MenuService categories', () => {
  it('adds categories used by items but missing from the saved list', async () => {
    const service = await createService([makeItem('a', 'CrunchX')], []);
    expect(service.categories()).toEqual(['CrunchX']);
  });

  it('adds a new category at the end', async () => {
    const service = await createService([], ['CrunchX']);
    await service.addCategory('  Fries ');
    expect(service.categories()).toEqual(['CrunchX', 'Fries']);
  });

  it('moves a category up and down, and ignores a move past the ends', async () => {
    const service = await createService([], ['CrunchX', 'Fries', 'Drinks']);

    await service.moveCategory('Fries', -1);
    expect(service.categories()).toEqual(['Fries', 'CrunchX', 'Drinks']);

    await service.moveCategory('CrunchX', 1);
    expect(service.categories()).toEqual(['Fries', 'Drinks', 'CrunchX']);

    await service.moveCategory('Fries', -1);
    await service.moveCategory('CrunchX', 1);
    expect(service.categories()).toEqual(['Fries', 'Drinks', 'CrunchX']);
  });

  it('keeps the new order after the menu is loaded again', async () => {
    const service = await createService([makeItem('a', 'CrunchX')], ['CrunchX', 'Fries']);
    await service.moveCategory('Fries', -1);

    await service.loadMenu();
    expect(service.categories()).toEqual(['Fries', 'CrunchX']);
  });

  it('rejects an empty name and a name that already exists in any capitals', async () => {
    const service = await createService([], ['CrunchX']);
    await expect(service.addCategory('   ')).rejects.toThrow('Enter a category name');
    await expect(service.addCategory('crunchx')).rejects.toThrow('already exists');
  });

  it('renames a category and moves its items', async () => {
    const service = await createService(
      [makeItem('a', 'CrunchX'), makeItem('b', 'Fries')],
      ['CrunchX', 'Fries'],
    );
    await service.renameCategory('CrunchX', 'Burgers');

    expect(service.categories()).toEqual(['Burgers', 'Fries']);
    expect(service.items().map((item) => item.category)).toEqual(['Burgers', 'Fries']);
  });

  it('allows renaming a category only to change its capitals', async () => {
    const service = await createService([], ['crunchx']);
    await service.renameCategory('crunchx', 'CrunchX');
    expect(service.categories()).toEqual(['CrunchX']);
  });

  it('deletes a category but keeps its items with no category', async () => {
    const service = await createService(
      [makeItem('a', 'CrunchX'), makeItem('b', 'Fries')],
      ['CrunchX', 'Fries'],
    );
    await service.deleteCategory('CrunchX');

    expect(service.categories()).toEqual(['Fries']);
    expect(service.items().map((item) => item.category)).toEqual(['', 'Fries']);
  });
});

describe('MenuService change log', () => {
  it('logs a new item, a price change and a delete', async () => {
    const service = await createService([], []);
    const item = makeItem('a', 'CrunchX');

    await service.saveItem(item);
    await service.saveItem({ ...item, price: 60 });
    await service.deleteItem('a');

    const entries = await changeLogStorage.getRecentEntries(10);
    const summaries = entries.map((entry) => entry.summary).sort();
    expect(summaries).toEqual([
      'Added item "Item a"',
      'Changed item "Item a"',
      'Deleted item "Item a"',
    ]);
    const priceChange = entries.find((entry) => entry.summary.startsWith('Changed'));
    expect(priceChange?.changes).toEqual([{ field: 'Price', from: '50', to: '60' }]);
  });

  it('logs a category rename with the number of items moved', async () => {
    const service = await createService([makeItem('a', 'crunchx')], ['crunchx']);

    await service.renameCategory('crunchx', 'CrunchX');

    const entries = await changeLogStorage.getRecentEntries(10);
    expect(entries[0].summary).toBe('Renamed category "crunchx" to "CrunchX" (1 items moved)');
  });

  it('does not log an item saved without any change', async () => {
    const item = makeItem('a', 'CrunchX');
    const service = await createService([item], ['CrunchX']);

    await service.saveItem({ ...item });

    expect(await changeLogStorage.getRecentEntries(10)).toEqual([]);
  });
});
