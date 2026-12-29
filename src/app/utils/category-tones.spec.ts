import { NEUTRAL_TONE, getCategoryTone } from './category-tones';

describe('getCategoryTone', () => {
  const categories = ['CrunchX', 'Fries', 'Beverages'];

  it('gives every category in the list its own colour', () => {
    const dots = categories.map((category) => getCategoryTone(category, categories).dot);
    expect(new Set(dots).size).toBe(3);
  });

  it('gives the same category the same colour every time', () => {
    expect(getCategoryTone('Fries', categories)).toBe(getCategoryTone('Fries', categories));
  });

  it('gives a category that is not in the list the neutral look', () => {
    expect(getCategoryTone('', categories)).toBe(NEUTRAL_TONE);
    expect(getCategoryTone('Unknown', categories)).toBe(NEUTRAL_TONE);
  });

  it('starts handing out colours again after eight categories', () => {
    const many = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i'];
    expect(getCategoryTone('i', many)).toBe(getCategoryTone('a', many));
    expect(getCategoryTone('h', many)).not.toBe(getCategoryTone('a', many));
  });
});
