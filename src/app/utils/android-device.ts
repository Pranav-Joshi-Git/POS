// What the browser tells us about the device.
export interface DeviceSignals {
  userAgent: string;
  platform: string; // navigator.platform, e.g. "Linux armv81"
  maxTouchPoints: number;
  hasCoarsePointer: boolean; // true when the main pointer is a finger, not a mouse
}

// True for an Android phone or tablet. Normally the user agent says "Android". Chrome's "Desktop site"
// mode hides that word, but the platform ("Linux ..."), the touchscreen and the finger pointer stay,
// so those are checked as well. A Linux computer with a mouse does not match.
export function looksLikeAndroidDevice(signals: DeviceSignals): boolean {
  if (/android/i.test(signals.userAgent)) {
    return true;
  }
  const isLinuxPlatform = /^linux/i.test(signals.platform);
  return isLinuxPlatform && signals.maxTouchPoints > 0 && signals.hasCoarsePointer;
}
