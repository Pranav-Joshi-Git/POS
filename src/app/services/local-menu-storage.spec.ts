import { MenuItem } from '../models/menu-item.model';
import { LocalMenuStorage } from './local-menu-storage';

function makeItem(id: string, price: number): MenuItem {
  return { id, category: 'Test', name: `Item ${id}`, description: '', price, available: true };
}

describe('LocalMenuStorage', () => {
  let storage: LocalMenuStorage;

  beforeEach(() => {
    localStorage.clear();
    storage = new LocalMenuStorage();
  });

  it('starts empty', async () => {
    expect(await storage.getItems()).toEqual([]);
    expect(await storage.getCategories()).toEqual([]);
  });

  it('adds a new item and updates an existing one', async () => {
    await storage.saveItem(makeItem('a', 50));
    await storage.saveItem(makeItem('b', 60));
    await storage.saveItem(makeItem('a', 55));

    const items = await storage.getItems();
    expect(items.map((item) => item.id)).toEqual(['a', 'b']);
    expect(items[0].price).toBe(55);
  });

  it('deletes an item', async () => {
    await storage.saveItem(makeItem('a', 50));
    await storage.saveItem(makeItem('b', 60));
    await storage.deleteItem('a');

    const items = await storage.getItems();
    expect(items.map((item) => item.id)).toEqual(['b']);
  });

  it('replaces all items', async () => {
    await storage.saveItem(makeItem('a', 50));
    await storage.replaceAllItems([makeItem('x', 10), makeItem('y', 20)]);

    const items = await storage.getItems();
    expect(items.map((item) => item.id)).toEqual(['x', 'y']);
  });

  it('saves and returns categories in order', async () => {
    await storage.saveCategories(['Fries', 'CrunchX']);
    expect(await storage.getCategories()).toEqual(['Fries', 'CrunchX']);
  });
});
