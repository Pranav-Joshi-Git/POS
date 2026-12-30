import { ChangeLogEntry } from '../models/change-log.model';

// What the app needs from "somewhere that stores the change log".
// FirestoreChangeLogStorage is the real one; LocalChangeLogStorage is a fake for unit tests.
export abstract class ChangeLogStorage {
  // Adds one entry. Entries are never edited or deleted.
  abstract addEntry(entry: ChangeLogEntry): Promise<void>;

  // Returns the newest entries first, at most `maxEntries` of them.
  abstract getRecentEntries(maxEntries: number): Promise<ChangeLogEntry[]>;
}
