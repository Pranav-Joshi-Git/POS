import { MenuItem } from '../models/menu-item.model';
import { DEFAULT_SETTINGS } from '../data/default-settings';
import {
  buildChangeEntry,
  compareSettings,
  describeCategoryDeleted,
  describeCategoryRenamed,
  describeItemChange,
  describeSettingsChange,
  describeValue,
} from './change-log';

const BIG_CRUNCH: MenuItem = {
  id: 'item-1',
  category: 'CrunchX',
  name: 'Big Crunch',
  description: 'Double Patty Delight',
  price: 110,
  available: true,
};

describe('describeValue', () => {
  it('writes on/off for yes/no values', () => {
    expect(describeValue(true)).toBe('on');
    expect(describeValue(false)).toBe('off');
  });

  it('writes (empty) for blank values and joins lists with commas', () => {
    expect(describeValue('')).toBe('(empty)');
    expect(describeValue([])).toBe('(empty)');
    expect(describeValue(['a', 'b'])).toBe('a, b');
    expect(describeValue(32)).toBe('32');
  });
});

describe('compareSettings', () => {
  it('finds nothing when the settings are the same', () => {
    expect(compareSettings(DEFAULT_SETTINGS, { ...DEFAULT_SETTINGS })).toEqual([]);
  });

  it('shows the old and the new value of a changed setting', () => {
    const changes = compareSettings(DEFAULT_SETTINGS, { ...DEFAULT_SETTINGS, receiptWidth: 39 });
    expect(changes).toEqual([{ field: 'Receipt width (characters)', from: '32', to: '39' }]);
  });

  it('shows a yes/no setting as on and off', () => {
    const changes = compareSettings(DEFAULT_SETTINGS, { ...DEFAULT_SETTINGS, gstEnabled: true });
    expect(changes).toEqual([{ field: 'GST on bills', from: 'off', to: 'on' }]);
  });

  it('shows a changed order type charge by the type name', () => {
    const orderTypes = DEFAULT_SETTINGS.orderTypes.map((type, index) =>
      index === 0 ? { ...type, charge: type.charge + 10 } : type,
    );
    const changes = compareSettings(DEFAULT_SETTINGS, { ...DEFAULT_SETTINGS, orderTypes });
    expect(changes.length).toBe(1);
    expect(changes[0].field).toBe(`Order type "${DEFAULT_SETTINGS.orderTypes[0].name}": charge`);
    expect(changes[0].to).toBe(String(DEFAULT_SETTINGS.orderTypes[0].charge + 10));
  });

  it('shows an added and a removed payment mode', () => {
    const [first, ...rest] = DEFAULT_SETTINGS.paymentModes;
    const added = { id: 'card', name: 'Card', isActive: true };
    const changes = compareSettings(DEFAULT_SETTINGS, {
      ...DEFAULT_SETTINGS,
      paymentModes: [...rest, added],
    });
    expect(changes).toContainEqual({ field: 'Payment mode "Card"', from: '(none)', to: 'added' });
    expect(changes).toContainEqual({
      field: `Payment mode "${first.name}"`,
      from: 'present',
      to: 'removed',
    });
  });
});

describe('describeSettingsChange', () => {
  it('returns null when nothing changed', () => {
    expect(describeSettingsChange(DEFAULT_SETTINGS, { ...DEFAULT_SETTINGS })).toBeNull();
  });

  it('lists the first three changed settings and counts the rest', () => {
    const draft = describeSettingsChange(DEFAULT_SETTINGS, {
      ...DEFAULT_SETTINGS,
      outletName: 'Other',
      tagline: 'Other',
      address: 'Other',
      phone: 'Other',
    });
    expect(draft?.area).toBe('settings');
    expect(draft?.summary).toBe('Settings changed: Outlet name, Tagline, Address and 1 more');
  });
});

describe('describeItemChange', () => {
  it('describes a new item', () => {
    const draft = describeItemChange(null, BIG_CRUNCH);
    expect(draft?.summary).toBe('Added item "Big Crunch"');
    expect(draft?.changes[0].to).toBe('Big Crunch · CrunchX · Rs.110');
  });

  it('describes a deleted item', () => {
    const draft = describeItemChange(BIG_CRUNCH, null);
    expect(draft?.summary).toBe('Deleted item "Big Crunch"');
    expect(draft?.changes[0].to).toBe('(deleted)');
  });

  it('lists only the fields that changed on an edit', () => {
    const draft = describeItemChange(BIG_CRUNCH, { ...BIG_CRUNCH, price: 120, available: false });
    expect(draft?.changes).toEqual([
      { field: 'Price', from: '110', to: '120' },
      { field: 'Available today', from: 'on', to: 'off' },
    ]);
  });

  it('returns null when an edit changed nothing', () => {
    expect(describeItemChange(BIG_CRUNCH, { ...BIG_CRUNCH })).toBeNull();
  });
});

describe('category changes', () => {
  it('says how many items moved on a rename', () => {
    const draft = describeCategoryRenamed('Fries', 'Sides', 4);
    expect(draft.summary).toBe('Renamed category "Fries" to "Sides" (4 items moved)');
    expect(draft.changes).toEqual([{ field: 'Category name', from: 'Fries', to: 'Sides' }]);
  });

  it('says how many items lost their category on a delete', () => {
    expect(describeCategoryDeleted('Fries', 4).summary).toBe(
      'Deleted category "Fries" (4 items now have no category)',
    );
  });
});

describe('buildChangeEntry', () => {
  it('adds the time in UTC, the day in IST and who made the change', () => {
    // 20:30 UTC is already the next day in India (02:00 IST).
    const draft = describeItemChange(null, BIG_CRUNCH)!;
    const entry = buildChangeEntry(draft, 'owner@example.com', new Date('2026-12-29T20:30:00Z'));
    expect(entry.changedAt).toBe('2026-12-29T20:30:00.000Z');
    expect(entry.changedAtIst).toBe('2026-12-30T02:00:00+05:30');
    expect(entry.isoDate).toBe('2026-12-30');
    expect(entry.changedBy).toBe('owner@example.com');
    expect(entry.id).not.toBe('');
    expect(entry.summary).toBe(draft.summary);
  });
});
