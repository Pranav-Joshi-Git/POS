import { parseMenuJson } from './menu-json';

describe('parseMenuJson', () => {
  it('reads a plain list of items and builds the categories from them', () => {
    const item = {
      id: 'a',
      category: 'CrunchX',
      name: 'Classic',
      description: 'Plain',
      price: 50,
      available: false,
    };
    const menu = parseMenuJson(JSON.stringify([item]));
    expect(menu.items).toEqual([item]);
    expect(menu.categories).toEqual(['CrunchX']);
  });

  it('reads the export format, keeping the category order and empty categories', () => {
    const text = JSON.stringify({
      categories: ['Fries', 'Drinks', 'CrunchX'],
      items: [{ category: 'CrunchX', name: 'Classic', price: 50 }],
    });
    expect(parseMenuJson(text).categories).toEqual(['Fries', 'Drinks', 'CrunchX']);
  });

  it('fills in id, description, availability and category when missing', () => {
    const text = JSON.stringify([{ name: 'Fries', price: 40 }]);
    const [item] = parseMenuJson(text).items;
    expect(item.id).not.toBe('');
    expect(item.description).toBe('');
    expect(item.available).toBe(true);
    expect(item.category).toBe('');
  });

  it('rejects text that is not JSON', () => {
    expect(() => parseMenuJson('hello')).toThrow('not valid JSON');
  });

  it('rejects a file that is not a list of items', () => {
    expect(() => parseMenuJson('{"name":"x"}')).toThrow('list of items');
  });

  it('rejects a file with no items', () => {
    expect(() => parseMenuJson('[]')).toThrow('no items');
  });

  it('rejects an item without a name or a whole-rupee price', () => {
    expect(() => parseMenuJson('[{"price":10}]')).toThrow('needs a name');
    expect(() => parseMenuJson('[{"name":"A","price":10.5}]')).toThrow('whole rupees');
  });

  it('rejects two items with the same id', () => {
    const text = JSON.stringify([
      { id: 'a', name: 'One', price: 10 },
      { id: 'a', name: 'Two', price: 20 },
    ]);
    expect(() => parseMenuJson(text)).toThrow('share the id');
  });
});
