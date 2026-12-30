import { TestBed } from '@angular/core/testing';
import { DEFAULT_SETTINGS } from '../data/default-settings';
import { AuthService } from './auth.service';
import { AuthStorage } from './auth-storage';
import { ChangeLogStorage } from './change-log-storage';
import { LocalChangeLogStorage } from './local-change-log-storage';
import { LocalAuthStorage } from './local-auth-storage';
import { LocalSettingsStorage } from './local-settings-storage';
import { SettingsService } from './settings.service';
import { SettingsStorage } from './settings-storage';

// Creates an AuthService with local storage and waits until the saved login has been read.
async function createService(): Promise<AuthService> {
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({
    providers: [
      { provide: AuthStorage, useValue: new LocalAuthStorage() },
      { provide: SettingsStorage, useValue: new LocalSettingsStorage() },
      { provide: ChangeLogStorage, useValue: new LocalChangeLogStorage() },
    ],
  });
  const service = TestBed.inject(AuthService);
  await service.whenReady();
  return service;
}

describe('AuthService', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('starts with nobody signed in', async () => {
    const service = await createService();
    expect(service.user()).toBeNull();
    expect(service.canVoid()).toBe(false);
  });

  it('refuses a wrong password', async () => {
    const service = await createService();
    await expect(service.signIn('admin@crunchx.test', 'nope')).rejects.toThrow('Wrong email');
    expect(service.user()).toBeNull();
  });

  it('keeps the login after a reload and forgets it on sign out', async () => {
    const service = await createService();
    await service.signIn('Admin@crunchx.test', 'admin123');

    const afterReload = await createService();
    expect(afterReload.user()?.role).toBe('admin');

    await afterReload.signOut();
    expect((await createService()).user()).toBeNull();
  });

  it('lets Admin void always, and Counter only when the setting is on', async () => {
    const service = await createService();
    await service.signIn('counter@crunchx.test', 'counter123');
    expect(service.canVoid()).toBe(false);

    const settingsService = TestBed.inject(SettingsService);
    await settingsService.saveSettings({ ...DEFAULT_SETTINGS, counterCanVoid: true });
    expect(service.canVoid()).toBe(true);

    await settingsService.saveSettings({ ...DEFAULT_SETTINGS, counterCanVoid: false });
    await service.signOut();
    await service.signIn('admin@crunchx.test', 'admin123');
    expect(service.canVoid()).toBe(true);
  });
});
