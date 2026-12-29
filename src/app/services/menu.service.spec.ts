import { TestBed } from '@angular/core/testing';
import { MenuItem } from '../models/menu-item.model';
import { LocalMenuStorage } from './local-menu-storage';
import { MenuStorage } from './menu-storage';
import { MenuService } from './menu.service';

function makeItem(id: string, category: string): MenuItem {
  return { id, category, name: `Item ${id}`, description: '', price: 50, available: true };
}

// Creates a MenuService that starts with the given saved items and categories.
async function createService(items: MenuItem[], categories: string[]): Promise<MenuService> {
  localStorage.clear();
  const storage = new LocalMenuStorage();
  await storage.replaceAllItems(items);
  await storage.saveCategories(categories);

  TestBed.resetTestingModule();
  TestBed.configureTestingModule({ providers: [{ provide: MenuStorage, useValue: storage }] });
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
