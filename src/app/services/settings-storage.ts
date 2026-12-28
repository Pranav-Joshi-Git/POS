import { Settings } from '../models/settings.model';

// What the app needs from "somewhere that stores the settings".
// LocalSettingsStorage keeps them in the browser; a Firestore version can replace it later.
export abstract class SettingsStorage {
  // Returns the saved settings, or null if none have been saved yet.
  abstract getSettings(): Promise<Settings | null>;

  // Saves the settings (all of them).
  abstract saveSettings(settings: Settings): Promise<void>;
}
