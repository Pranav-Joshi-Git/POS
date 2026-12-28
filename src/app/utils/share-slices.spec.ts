import { buildShareSlices } from './share-slices';

describe('buildShareSlices', () => {
  const known = [
    { key: 'cash', label: 'Cash' },
    { key: 'upi', label: 'UPI' },
    { key: 'card', label: 'Card' },
  ];

  it('gives each choice a colour by its place in the list, and leaves out choices with no sales', () => {
    const slices = buildShareSlices(known, [
      { key: 'card', amount: 50 },
      { key: 'cash', amount: 100 },
    ]);

    expect(slices).toEqual([
      { label: 'Cash', amount: 100, colourSlot: 1 },
      { label: 'Card', amount: 50, colourSlot: 3 },
    ]);
  });

  it('uses the current name of a choice', () => {
    const slices = buildShareSlices(
      [{ key: 'upi', label: 'PhonePe' }],
      [{ key: 'upi', amount: 10 }],
    );
    expect(slices[0].label).toBe('PhonePe');
  });

  it('groups unknown keys and choices past the fifth as Other', () => {
    const manyKnown = ['a', 'b', 'c', 'd', 'e', 'f'].map((key) => ({ key, label: key }));
    const slices = buildShareSlices(manyKnown, [
      { key: 'a', amount: 10 },
      { key: 'f', amount: 20 },
      { key: 'gone', amount: 5 },
    ]);

    expect(slices).toEqual([
      { label: 'a', amount: 10, colourSlot: 1 },
      { label: 'Other', amount: 25, colourSlot: 0 },
    ]);
  });

  it('gives no slices when nothing was sold', () => {
    expect(buildShareSlices(known, [])).toEqual([]);
  });
});
