import { ChangeDraft, ChangeLogEntry, FieldChange } from '../models/change-log.model';
import { MenuItem } from '../models/menu-item.model';
import { PaymentModeOption, OrderTypeOption, Settings } from '../models/settings.model';
import { createId } from './create-id';
import { getIstIsoDate, getIstIsoDateTime } from './ist-date';

// Readable names for the settings, used in the change log. A setting that is not listed here
// shows under its code name, so a new setting is still logged even if nobody added a label.
const SETTING_LABELS: Record<string, string> = {
  voidReasons: 'Void reasons',
  counterCanVoid: 'Counter can void orders',
  outletName: 'Outlet name',
  tagline: 'Tagline',
  address: 'Address',
  phone: 'Phone',
  fssaiNumber: 'FSSAI number',
  gstin: 'GSTIN',
  gstEnabled: 'GST on bills',
  gstPercent: 'GST rate (%)',
  pricesIncludeGst: 'Prices include GST',
  receiptFooter: 'Receipt footer',
  printItemDescriptions: 'Print item descriptions on the bill',
  printAfterOrder: 'Print after saving an order',
  firstOrderNumber: 'First order number of the day',
  receiptWidth: 'Receipt width (characters)',
  tearGapLines: 'Blank lines above TEAR HERE',
  endBlankLines: 'Blank lines after the bill',
  maxReportDays: 'Longest report range (days)',
  readWarningPercent: 'Read warning (%)',
};

// Settings that are lists of options; they are compared item by item (see compareOptionLists).
const OPTION_LIST_LABELS: Record<string, string> = {
  paymentModes: 'Payment mode',
  orderTypes: 'Order type',
};

// Turns any value into text for the log: "on"/"off" for yes/no, "(empty)" for blank, a list with commas.
export function describeValue(value: unknown): string {
  if (typeof value === 'boolean') {
    return value ? 'on' : 'off';
  }
  if (Array.isArray(value)) {
    return value.length === 0 ? '(empty)' : value.join(', ');
  }
  if (value === undefined || value === null || value === '') {
    return '(empty)';
  }
  return String(value);
}

// The fields that differ between the old and the new settings. Empty when nothing changed.
export function compareSettings(before: Settings, after: Settings): FieldChange[] {
  const changes: FieldChange[] = [];
  const oldValues = before as unknown as Record<string, unknown>;
  const newValues = after as unknown as Record<string, unknown>;

  for (const key of Object.keys(newValues)) {
    const optionLabel = OPTION_LIST_LABELS[key];
    if (optionLabel) {
      const oldList = oldValues[key] as (PaymentModeOption | OrderTypeOption)[];
      const newList = newValues[key] as (PaymentModeOption | OrderTypeOption)[];
      changes.push(...compareOptionLists(optionLabel, oldList ?? [], newList));
      continue;
    }

    const oldText = describeValue(oldValues[key]);
    const newText = describeValue(newValues[key]);
    if (oldText !== newText) {
      changes.push({ field: SETTING_LABELS[key] ?? key, from: oldText, to: newText });
    }
  }
  return changes;
}

// Compares two lists of options (payment modes or order types), matching them by id so a rename
// shows as a rename and not as "one removed, one added".
function compareOptionLists(
  label: string,
  before: (PaymentModeOption | OrderTypeOption)[],
  after: (PaymentModeOption | OrderTypeOption)[],
): FieldChange[] {
  const changes: FieldChange[] = [];

  for (const newOption of after) {
    const oldOption = before.find((option) => option.id === newOption.id);
    if (!oldOption) {
      changes.push({ field: `${label} "${newOption.name}"`, from: '(none)', to: 'added' });
      continue;
    }

    const oldFields = oldOption as unknown as Record<string, unknown>;
    const newFields = newOption as unknown as Record<string, unknown>;
    for (const key of ['name', 'charge', 'isActive']) {
      if (!(key in newFields) && !(key in oldFields)) {
        continue;
      }
      const oldText = describeValue(oldFields[key]);
      const newText = describeValue(newFields[key]);
      if (oldText !== newText) {
        const fieldName = key === 'isActive' ? 'active' : key;
        changes.push({
          field: `${label} "${oldOption.name}": ${fieldName}`,
          from: oldText,
          to: newText,
        });
      }
    }
  }

  for (const oldOption of before) {
    if (!after.some((option) => option.id === oldOption.id)) {
      changes.push({ field: `${label} "${oldOption.name}"`, from: 'present', to: 'removed' });
    }
  }
  return changes;
}

// The log line for a Settings save, or null when nothing changed.
export function describeSettingsChange(before: Settings, after: Settings): ChangeDraft | null {
  const changes = compareSettings(before, after);
  if (changes.length === 0) {
    return null;
  }
  const names = changes.map((change) => change.field);
  const summary =
    names.length <= 3
      ? `Settings changed: ${names.join(', ')}`
      : `Settings changed: ${names.slice(0, 3).join(', ')} and ${names.length - 3} more`;
  return { area: 'settings', summary, changes };
}

// A menu item in one line, e.g. "Big Crunch · CrunchX · Rs.110".
function describeItem(item: MenuItem): string {
  return `${item.name} · ${item.category === '' ? 'no category' : item.category} · Rs.${item.price}`;
}

// The log line for adding, editing or deleting one menu item. Pass null as `before` for a new item
// and null as `after` for a deleted one. Returns null when an edit changed nothing.
export function describeItemChange(
  before: MenuItem | null,
  after: MenuItem | null,
): ChangeDraft | null {
  if (before === null && after !== null) {
    return {
      area: 'menu',
      summary: `Added item "${after.name}"`,
      changes: [{ field: 'Item', from: '(none)', to: describeItem(after) }],
    };
  }
  if (before !== null && after === null) {
    return {
      area: 'menu',
      summary: `Deleted item "${before.name}"`,
      changes: [{ field: 'Item', from: describeItem(before), to: '(deleted)' }],
    };
  }
  if (before === null || after === null) {
    return null;
  }

  const changes: FieldChange[] = [];
  const fields: { key: keyof MenuItem; label: string }[] = [
    { key: 'name', label: 'Name' },
    { key: 'category', label: 'Category' },
    { key: 'price', label: 'Price' },
    { key: 'description', label: 'Description' },
    { key: 'available', label: 'Available today' },
  ];
  for (const field of fields) {
    const oldText = describeValue(before[field.key]);
    const newText = describeValue(after[field.key]);
    if (oldText !== newText) {
      changes.push({ field: field.label, from: oldText, to: newText });
    }
  }
  if (changes.length === 0) {
    return null;
  }
  return { area: 'menu', summary: `Changed item "${before.name}"`, changes };
}

// The log line for adding a category.
export function describeCategoryAdded(name: string): ChangeDraft {
  return {
    area: 'categories',
    summary: `Added category "${name}"`,
    changes: [{ field: 'Category', from: '(none)', to: name }],
  };
}

// The log line for moving a category up or down (the whole order is shown, before and after).
export function describeCategoryMoved(
  name: string,
  before: string[],
  after: string[],
): ChangeDraft {
  return {
    area: 'categories',
    summary: `Moved category "${name}"`,
    changes: [{ field: 'Category order', from: describeValue(before), to: describeValue(after) }],
  };
}

// The log line for renaming a category. `itemCount` is how many menu items were moved to the new name.
export function describeCategoryRenamed(
  oldName: string,
  newName: string,
  itemCount: number,
): ChangeDraft {
  return {
    area: 'categories',
    summary: `Renamed category "${oldName}" to "${newName}" (${itemCount} items moved)`,
    changes: [{ field: 'Category name', from: oldName, to: newName }],
  };
}

// The log line for deleting a category. `itemCount` is how many menu items are left without a category.
export function describeCategoryDeleted(name: string, itemCount: number): ChangeDraft {
  return {
    area: 'categories',
    summary: `Deleted category "${name}" (${itemCount} items now have no category)`,
    changes: [{ field: 'Category', from: name, to: '(deleted)' }],
  };
}

// The log line for replacing the whole menu (an import, or "Load default menu").
export function describeMenuReplaced(
  before: { items: number; categories: number },
  after: { items: number; categories: number },
): ChangeDraft {
  return {
    area: 'menu',
    summary: 'Replaced the whole menu (import or default menu)',
    changes: [
      { field: 'Items', from: String(before.items), to: String(after.items) },
      { field: 'Categories', from: String(before.categories), to: String(after.categories) },
    ],
  };
}

// Turns a draft into a log entry by adding the id, the time (UTC), the IST day and the person.
export function buildChangeEntry(draft: ChangeDraft, changedBy: string, now: Date): ChangeLogEntry {
  return {
    ...draft,
    id: createId(),
    changedAt: now.toISOString(),
    changedAtIst: getIstIsoDateTime(now),
    isoDate: getIstIsoDate(now),
    changedBy,
  };
}
