import { DEFAULT_SETTINGS } from '../data/default-settings';
import { mergeSettings } from './merge-settings';

describe('mergeSettings', () => {
  it('uses the defaults when nothing is saved', () => {
    expect(mergeSettings(null)).toEqual(DEFAULT_SETTINGS);
  });

  it('fills in what is missing from the defaults', () => {
    const settings = mergeSettings({ outletName: 'My Shop' });

    expect(settings.outletName).toBe('My Shop');
    expect(settings.receiptFooter).toBe(DEFAULT_SETTINGS.receiptFooter);
    expect(settings.paymentModes).toEqual(DEFAULT_SETTINGS.paymentModes);
    expect(settings.voidReasons).toEqual(DEFAULT_SETTINGS.voidReasons);
  });

  it('turns the old takeaway charge into the charge of the Takeaway order type', () => {
    const settings = mergeSettings({ takeawayCharge: 10, outletName: 'My Shop' });
    const takeaway = settings.orderTypes.find((orderType) => orderType.id === 'takeaway');

    expect(takeaway?.charge).toBe(10);
    expect('takeawayCharge' in settings).toBe(false);
  });

  it('keeps saved order types and ignores an old takeaway charge', () => {
    const savedTypes = [{ id: 'delivery', name: 'Delivery', charge: 20, isActive: true }];
    const settings = mergeSettings({ takeawayCharge: 10, orderTypes: savedTypes });

    expect(settings.orderTypes).toEqual(savedTypes);
  });
});
