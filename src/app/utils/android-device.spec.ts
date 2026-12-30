import { DeviceSignals, looksLikeAndroidDevice } from './android-device';

// What a real Android phone reported in Chrome (normal mode).
const NORMAL_MODE: DeviceSignals = {
  userAgent:
    'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Mobile Safari/537.36',
  platform: 'Linux armv81',
  maxTouchPoints: 5,
  hasCoarsePointer: true,
};

// The same phone with "Desktop site" switched on: the user agent no longer says Android.
const DESKTOP_SITE_MODE: DeviceSignals = {
  ...NORMAL_MODE,
  userAgent:
    'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36',
};

describe('looksLikeAndroidDevice', () => {
  it('recognises Android from the user agent', () => {
    expect(looksLikeAndroidDevice(NORMAL_MODE)).toBe(true);
  });

  it('still recognises an Android device in "Desktop site" mode', () => {
    expect(looksLikeAndroidDevice(DESKTOP_SITE_MODE)).toBe(true);
  });

  it('does not treat a Linux computer with a mouse as Android', () => {
    const linuxComputer = {
      ...DESKTOP_SITE_MODE,
      platform: 'Linux x86_64',
      maxTouchPoints: 0,
      hasCoarsePointer: false,
    };
    expect(looksLikeAndroidDevice(linuxComputer)).toBe(false);
  });

  it('does not treat a touchscreen Linux laptop with a mouse as Android', () => {
    const touchLaptop = { ...DESKTOP_SITE_MODE, platform: 'Linux x86_64', hasCoarsePointer: false };
    expect(looksLikeAndroidDevice(touchLaptop)).toBe(false);
  });

  it('does not treat Windows or a Mac as Android', () => {
    const windows = {
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/159.0.0.0 Safari/537.36',
      platform: 'Win32',
      maxTouchPoints: 0,
      hasCoarsePointer: false,
    };
    const mac = { ...windows, platform: 'MacIntel' };
    expect(looksLikeAndroidDevice(windows)).toBe(false);
    expect(looksLikeAndroidDevice(mac)).toBe(false);
  });
});
