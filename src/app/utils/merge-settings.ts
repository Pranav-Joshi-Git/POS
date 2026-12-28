import { DEFAULT_SETTINGS } from '../data/default-settings';
import { Settings } from '../models/settings.model';

// Settings as they may be stored. The first version of the app saved one "takeawayCharge"
// and no lists of payment modes and order types.
export interface SavedSettings extends Partial<Settings> {
  takeawayCharge?: number;
}

// Combines saved settings with the defaults. Anything missing (for example a setting added in a
// later version of the app) falls back to its default value.
export function mergeSettings(saved: SavedSettings | null): Settings {
  if (saved === null) {
    return DEFAULT_SETTINGS;
  }

  const { takeawayCharge, ...savedSettings } = saved;
  const merged: Settings = { ...DEFAULT_SETTINGS, ...savedSettings };

  // Keep the takeaway charge the owner had set before order types became editable.
  if (!saved.orderTypes && takeawayCharge !== undefined) {
    merged.orderTypes = DEFAULT_SETTINGS.orderTypes.map((orderType) => {
      return orderType.id === 'takeaway' ? { ...orderType, charge: takeawayCharge } : orderType;
    });
  }
  return merged;
}
