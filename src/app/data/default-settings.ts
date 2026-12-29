import { Settings } from '../models/settings.model';

// Settings used until the owner saves their own on the Settings screen.
export const DEFAULT_SETTINGS: Settings = {
  voidReasons: ['Wrong item', 'Customer left', 'Duplicate order', 'Owner order', 'Donation'],
  counterCanVoid: false,
  paymentModes: [
    { id: 'cash', name: 'Cash', isActive: true },
    { id: 'upi', name: 'UPI', isActive: true },
  ],
  orderTypes: [
    { id: 'dine-in', name: 'Dine-In', charge: 0, isActive: true },
    { id: 'takeaway', name: 'Takeaway', charge: 5, isActive: true },
  ],
  outletName: 'CrunchX',
  tagline: 'By Ram Bhandaar',
  address: '',
  phone: '',
  fssaiNumber: '',
  gstin: '',
  gstEnabled: false,
  gstPercent: 5,
  pricesIncludeGst: true,
  receiptFooter: 'Thank you! Visit again.',
  printItemDescriptions: true,
  printAfterOrder: true,
  firstOrderNumber: 101,
  receiptWidth: 32,
  tearGapLines: 5,
  endBlankLines: 4,
  maxReportDays: 31,
  readWarningPercent: 50,
};
