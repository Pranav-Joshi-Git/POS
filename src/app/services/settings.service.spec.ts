import { TestBed } from '@angular/core/testing';
import { DEFAULT_SETTINGS } from '../data/default-settings';
import { Settings } from '../models/settings.model';
import { AuthStorage } from './auth-storage';
import { ChangeLogStorage } from './change-log-storage';
import { LocalAuthStorage } from './local-auth-storage';
import { LocalChangeLogStorage } from './local-change-log-storage';
import { LocalSettingsStorage } from './local-settings-storage';
import { SettingsStorage } from './settings-storage';
import { SettingsService } from './settings.service';

// The change log of the service created by createService, so the tests can look at it.
let changeLogStorage: LocalChangeLogStorage;

// Creates a SettingsService on top of the given storage and waits until it has loaded.
async function createService(storage: LocalSettingsStorage): Promise<SettingsService> {
  TestBed.resetTestingModule();
  changeLogStorage = new LocalChangeLogStorage();
  TestBed.configureTestingModule({
    providers: [
      { provide: SettingsStorage, useValue: storage },
      { provide: ChangeLogStorage, useValue: changeLogStorage },
      { provide: AuthStorage, useValue: new LocalAuthStorage() },
    ],
  });
  const service = TestBed.inject(SettingsService);
  await vi.waitFor(() => expect(service.isLoaded()).toBe(true));
  return service;
}

describe('SettingsService', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('uses the default settings when nothing is saved', async () => {
    const service = await createService(new LocalSettingsStorage());
    expect(service.settings()).toEqual(DEFAULT_SETTINGS);
  });

  it('fills in defaults for settings that were not saved', async () => {
    const storage = new LocalSettingsStorage();
    // Simulates settings saved by an older version of the app that had fewer fields.
    await storage.saveSettings({ outletName: 'My Shop' } as Settings);

    const service = await createService(storage);
    expect(service.settings().outletName).toBe('My Shop');
    expect(service.settings().receiptFooter).toBe(DEFAULT_SETTINGS.receiptFooter);
  });

  it('keeps the takeaway charge saved by the first version of the app', async () => {
    const storage = new LocalSettingsStorage();
    await storage.saveSettings({
      takeawayCharge: 10,
      outletName: 'My Shop',
    } as unknown as Settings);

    const service = await createService(storage);
    const takeaway = service.settings().orderTypes.find((type) => type.id === 'takeaway');
    expect(takeaway?.charge).toBe(10);
  });

  it('lists only the active payment modes and order types', async () => {
    const service = await createService(new LocalSettingsStorage());

    await service.saveSettings({
      ...DEFAULT_SETTINGS,
      paymentModes: [
        { id: 'cash', name: 'Cash', isActive: true },
        { id: 'card', name: 'Card', isActive: false },
      ],
      orderTypes: [
        { id: 'dine-in', name: 'Dine-In', charge: 0, isActive: false },
        { id: 'delivery', name: 'Delivery', charge: 20, isActive: true },
      ],
    });

    expect(service.activePaymentModes().map((mode) => mode.id)).toEqual(['cash']);
    expect(service.activeOrderTypes().map((type) => type.id)).toEqual(['delivery']);
  });

  it('saves new settings', async () => {
    const storage = new LocalSettingsStorage();
    const service = await createService(storage);

    await service.saveSettings({ ...DEFAULT_SETTINGS, outletName: 'New Name' });

    expect(service.settings().outletName).toBe('New Name');
    expect((await storage.getSettings())?.outletName).toBe('New Name');
  });

  it('writes what changed to the change log', async () => {
    const service = await createService(new LocalSettingsStorage());

    await service.saveSettings({ ...DEFAULT_SETTINGS, receiptWidth: 39 });

    const entries = await changeLogStorage.getRecentEntries(10);
    expect(entries.length).toBe(1);
    expect(entries[0].area).toBe('settings');
    expect(entries[0].changes).toEqual([
      { field: 'Receipt width (characters)', from: '32', to: '39' },
    ]);
    expect(entries[0].changedBy).toBe('unknown');
  });

  it('does not write to the change log when nothing changed', async () => {
    const service = await createService(new LocalSettingsStorage());

    await service.saveSettings({ ...DEFAULT_SETTINGS });

    expect(await changeLogStorage.getRecentEntries(10)).toEqual([]);
  });
});
