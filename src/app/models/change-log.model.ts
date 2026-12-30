// What part of the app a change was made in.
export type ChangeArea = 'settings' | 'menu' | 'categories';

// One field that changed. Values are kept as plain text so every kind of field can be shown the same way.
export interface FieldChange {
  field: string; // e.g. "Receipt width" or "Price"
  from: string;
  to: string;
}

// A change, before it is given an id, a time and a person.
export interface ChangeDraft {
  area: ChangeArea;
  summary: string; // one short line for the list, e.g. 'Changed item "Big Crunch"'
  changes: FieldChange[];
}

// One line in the change log: who changed what, and when. Never edited or deleted.
// Saved in Firestore at outlets/{outletId}/changeLog/{id}.
export interface ChangeLogEntry extends ChangeDraft {
  id: string;
  changedAt: string; // ISO time in UTC, like Order.createdAt
  changedAtIst: string; // the same moment in India time, e.g. 2026-12-30T11:54:30+05:30
  isoDate: string; // the day in IST, like Order.isoDate
  changedBy: string; // the email of the person who was signed in
}
