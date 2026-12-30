import { ChangeDetectorRef, Component, computed, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import {
  FormArray,
  FormControl,
  FormGroup,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { ChangeHistory } from '../../components/change-history/change-history';
import { ToggleSwitch } from '../../components/toggle-switch/toggle-switch';
import { OrderTypeOption, PaymentModeOption, Settings } from '../../models/settings.model';
import { ConfirmService } from '../../services/confirm.service';
import { SettingsService } from '../../services/settings.service';
import { DEFAULT_SETTINGS } from '../../data/default-settings';
import { OTHER_VOID_REASON } from '../../data/void-reasons';
import { createId } from '../../utils/create-id';
import { buildReceipt } from '../../utils/receipt-builder';
import { createSampleOrder } from '../../utils/sample-order';

// A short message shown after saving (green for success, red for error).
interface StatusMessage {
  text: string;
  isError: boolean;
}

// One row of the payment modes list in the form.
type PaymentModeRow = FormGroup<{
  id: FormControl<string>;
  name: FormControl<string>;
  isActive: FormControl<boolean>;
}>;

// One row of the order types list in the form.
type OrderTypeRow = FormGroup<{
  id: FormControl<string>;
  name: FormControl<string>;
  charge: FormControl<number | null>;
  isActive: FormControl<boolean>;
}>;

// The Advanced tab is built from this list, so a new number setting is one more entry here.
const ADVANCED_FIELDS: AdvancedField[] = [
  {
    name: 'firstOrderNumber',
    label: 'First order number of each day',
    min: 1,
    max: 99999,
    impact:
      "Applies from the next day; today keeps counting from where it is. Order numbers start again every day, so yesterday's #101 and today's #101 are different orders (the date tells them apart in Reports and the CSV).",
  },
  {
    name: 'receiptWidth',
    label: 'Receipt width (characters per line)',
    min: 20,
    max: 64,
    impact:
      'Use 32 for a 58mm printer and 48 for an 80mm printer. Too high: the printer cuts or wraps lines and the bill looks broken. Too low: the bill is narrow. After changing it, check a print on the Printer test page.',
  },
  {
    name: 'tearGapLines',
    label: 'Blank lines above the TEAR HERE line',
    min: 0,
    max: 15,
    impact:
      "The gap between the kitchen slip and the bill. Too few: you may tear through the kitchen slip's text. Every extra line uses paper on every order.",
  },
  {
    name: 'endBlankLines',
    label: 'Blank lines after the bill',
    min: 0,
    max: 15,
    impact:
      "Pushes the bill past the printer's tear bar. Too few: the last lines (the footer) get cut off when you tear. Every extra line uses paper on every order.",
  },
  {
    name: 'maxReportDays',
    label: 'Longest report range (days)',
    min: 1,
    max: 92,
    impact:
      'Reports reads every order in the range, and each order costs one of the 50,000 free database reads per day. At about 200 orders a day, 31 days is roughly 6,000 reads. A longer range can use up the free limit and stop the app until about 1:30 PM IST.',
  },
  {
    name: 'readWarningPercent',
    label: 'Warn when this % of free reads is used',
    min: 10,
    max: 90,
    impact:
      'Shows a yellow warning strip once this device has used this share of the 50,000 free daily reads. It only warns and never stops anything. A lower number warns earlier.',
  },
];

// Everything typed in the form, as the form hands it over.
interface FormValues {
  outletName: string;
  tagline: string;
  address: string;
  phone: string;
  fssaiNumber: string;
  gstin: string;
  gstEnabled: boolean;
  gstPercent: number | null;
  pricesIncludeGst: boolean;
  receiptFooter: string;
  printItemDescriptions: boolean;
  printAfterOrder: boolean;
  firstOrderNumber: number | null;
  receiptWidth: number | null;
  tearGapLines: number | null;
  endBlankLines: number | null;
  maxReportDays: number | null;
  readWarningPercent: number | null;
  voidReasons: string[];
  counterCanVoid: boolean;
  paymentModes: { id: string; name: string; isActive: boolean }[];
  orderTypes: {
    id: string;
    name: string;
    charge: number | null;
    isActive: boolean;
  }[];
}

// The tabs of the Settings screen.
type SettingsTab = 'outlet' | 'orders' | 'receipt' | 'advanced' | 'history';

// The names of the number settings on the Advanced tab.
type AdvancedFieldName =
  | 'firstOrderNumber'
  | 'receiptWidth'
  | 'tearGapLines'
  | 'endBlankLines'
  | 'maxReportDays'
  | 'readWarningPercent';

// One number setting on the Advanced tab, with the range it may have and what changing it does.
interface AdvancedField {
  name: AdvancedFieldName;
  label: string;
  min: number;
  max: number;
  impact: string;
}

// Settings screen: outlet details, order types, payment modes, void reasons, GST/FSSAI and receipt text.
@Component({
  selector: 'app-settings-page',
  imports: [ReactiveFormsModule, RouterLink, ToggleSwitch, ChangeHistory],
  templateUrl: './settings-page.html',
})
export class SettingsPage {
  private readonly formBuilder = inject(NonNullableFormBuilder);
  private readonly settingsService = inject(SettingsService);
  private readonly confirmService = inject(ConfirmService);
  private readonly changeDetector = inject(ChangeDetectorRef);

  protected readonly statusMessage = signal<StatusMessage | null>(null);

  protected readonly tabs: { id: SettingsTab; label: string }[] = [
    { id: 'outlet', label: 'Outlet' },
    { id: 'orders', label: 'Orders' },
    { id: 'receipt', label: 'Receipt' },
    { id: 'advanced', label: 'Advanced' },
    { id: 'history', label: 'History' },
  ];

  protected readonly advancedFields = ADVANCED_FIELDS;
  protected readonly selectedTab = signal<SettingsTab>('outlet');

  protected readonly selectedTabClasses =
    'border-brand-orange text-brand-red dark:text-brand-orange';
  protected readonly normalTabClasses =
    'border-transparent text-ink/60 hover:text-ink dark:text-ink-dark/60 dark:hover:text-ink-dark';

  protected readonly inputClasses =
    'w-full rounded-xl border border-line bg-surface px-3 py-2.5 dark:border-line-dark dark:bg-surface-dark';

  // Same look, for inputs that sit in a row next to other things.
  protected readonly rowInputClasses =
    'min-w-0 rounded-xl border border-line bg-surface px-3 py-2.5 dark:border-line-dark dark:bg-surface-dark';

  protected readonly form = this.formBuilder.group({
    outletName: ['', Validators.required],
    tagline: [''],
    address: [''],
    phone: [''],
    fssaiNumber: [''],
    gstin: [''],
    gstEnabled: [DEFAULT_SETTINGS.gstEnabled],
    gstPercent: this.createPercentControl(DEFAULT_SETTINGS.gstPercent),
    pricesIncludeGst: [DEFAULT_SETTINGS.pricesIncludeGst],
    receiptFooter: [''],
    printItemDescriptions: [DEFAULT_SETTINGS.printItemDescriptions],
    printAfterOrder: [true],
    firstOrderNumber: this.createAdvancedControl('firstOrderNumber'),
    receiptWidth: this.createAdvancedControl('receiptWidth'),
    tearGapLines: this.createAdvancedControl('tearGapLines'),
    endBlankLines: this.createAdvancedControl('endBlankLines'),
    maxReportDays: this.createAdvancedControl('maxReportDays'),
    readWarningPercent: this.createAdvancedControl('readWarningPercent'),
    counterCanVoid: [false],
    voidReasons: this.formBuilder.array<FormControl<string>>([]),
    paymentModes: this.formBuilder.array<PaymentModeRow>([]),
    orderTypes: this.formBuilder.array<OrderTypeRow>([]),
  });

  // The ids that are already saved. A row with another id was added just now and is not saved yet.
  private readonly savedPaymentModeIds = computed(
    () => new Set(this.settingsService.settings().paymentModes.map((mode) => mode.id)),
  );
  private readonly savedOrderTypeIds = computed(
    () => new Set(this.settingsService.settings().orderTypes.map((type) => type.id)),
  );

  // The current form values, updated on every keystroke (not only the saved settings).
  private readonly formValues = toSignal(
    this.form.valueChanges.pipe(map(() => this.form.getRawValue())),
    { initialValue: this.form.getRawValue() },
  );

  // What the form is showing now, so the GST fields appear only when switched on.
  protected readonly gstIsOn = computed(() => this.formValues().gstEnabled);
  protected readonly pricesIncludeGstIsOn = computed(() => this.formValues().pricesIncludeGst);

  // True when GST is on but there is no GSTIN to print on the bill.
  protected readonly gstinIsMissing = computed(
    () => this.formValues().gstEnabled && this.formValues().gstin.trim() === '',
  );

  // A sample receipt built from what is typed in the form, shown next to it.
  protected readonly previewText = computed(() => {
    const settings = this.toSettings(this.formValues());
    return buildReceipt(createSampleOrder(settings), settings);
  });

  constructor() {
    // Fill the form with the saved settings, and again whenever they change (for example after saving).
    effect(() => {
      this.fillForm(this.settingsService.settings());
    });

    // A rate field only counts (and is only checked) while its checkbox is ticked.
    this.form.controls.gstEnabled.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.updateRateFields());
  }

  // Adds an empty void reason row at the end.
  protected addVoidReason(): void {
    this.form.controls.voidReasons.push(this.createVoidReasonRow(''));
  }

  // Moves a void reason up (-1) or down (1) in the list.
  protected moveVoidReason(index: number, direction: number): void {
    this.moveRow(this.form.controls.voidReasons, index, direction);
  }

  // Removes a void reason. Old orders keep the reason they were voided with.
  protected removeVoidReason(index: number): void {
    this.form.controls.voidReasons.removeAt(index);
  }

  // Adds an empty payment mode row at the end.
  protected addPaymentMode(): void {
    this.form.controls.paymentModes.push(
      this.createPaymentModeRow({ id: createId(), name: '', isActive: true }),
    );
  }

  // Adds an empty order type row at the end.
  protected addOrderType(): void {
    this.form.controls.orderTypes.push(
      this.createOrderTypeRow({
        id: createId(),
        name: '',
        charge: 0,
        isActive: true,
      }),
    );
  }

  // Moves a payment mode up (-1) or down (1) in the list.
  protected movePaymentMode(index: number, direction: number): void {
    this.moveRow(this.form.controls.paymentModes, index, direction);
  }

  // Moves an order type up (-1) or down (1) in the list.
  protected moveOrderType(index: number, direction: number): void {
    this.moveRow(this.form.controls.orderTypes, index, direction);
  }

  // Removes a payment mode row. A saved one asks first, because Reports will group its past sales as "Other".
  protected async removePaymentMode(index: number): Promise<void> {
    const row = this.form.controls.paymentModes.at(index);
    const isSaved = this.savedPaymentModeIds().has(row.controls.id.value);

    if (isSaved) {
      const confirmed = await this.askBeforeDeleting('payment mode', row.controls.name.value);
      if (!confirmed) {
        return;
      }
    }
    this.form.controls.paymentModes.removeAt(this.form.controls.paymentModes.controls.indexOf(row));
    this.changeDetector.markForCheck(); // the removal happens after an await, so ask for a redraw
  }

  // Removes an order type row. A saved one asks first, because Reports will group its past sales as "Other".
  protected async removeOrderType(index: number): Promise<void> {
    const row = this.form.controls.orderTypes.at(index);
    const isSaved = this.savedOrderTypeIds().has(row.controls.id.value);

    if (isSaved) {
      const confirmed = await this.askBeforeDeleting('order type', row.controls.name.value);
      if (!confirmed) {
        return;
      }
    }
    this.form.controls.orderTypes.removeAt(this.form.controls.orderTypes.controls.indexOf(row));
    this.changeDetector.markForCheck();
  }

  // Called when Save is tapped: checks the fields and saves them.
  protected async onSave(): Promise<void> {
    this.statusMessage.set(null);

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.selectedTab.set(this.findTabWithInvalidField());
      this.statusMessage.set({ text: 'Please fix the fields marked in red.', isError: true });
      return;
    }

    const newSettings = this.toSettings(this.form.getRawValue());
    const problem = this.findProblem(newSettings);
    if (problem !== '') {
      // Every problem findProblem looks for is about the lists on the Orders tab.
      this.selectedTab.set('orders');
      this.statusMessage.set({ text: problem, isError: true });
      return;
    }

    try {
      await this.settingsService.saveSettings(newSettings);
      this.statusMessage.set({ text: 'Settings saved.', isError: false });
    } catch (error) {
      const text = error instanceof Error ? error.message : 'Could not save. Please try again.';
      this.statusMessage.set({ text, isError: true });
    }
  }

  // The first tab that has a field with a problem, so the cashier lands on it after tapping Save.
  private findTabWithInvalidField(): SettingsTab {
    const controls = this.form.controls;
    if (controls.outletName.invalid) {
      return 'outlet';
    }
    const advancedTabHasProblem = this.advancedFields.some((field) => controls[field.name].invalid);
    if (advancedTabHasProblem) {
      return 'advanced';
    }
    const ordersTabHasProblem =
      controls.orderTypes.invalid ||
      controls.paymentModes.invalid ||
      controls.voidReasons.invalid ||
      controls.gstPercent.invalid;
    return ordersTabHasProblem ? 'orders' : this.selectedTab();
  }

  // Puts the six Advanced settings back to their starting values (not saved until Save is tapped).
  protected restoreAdvancedDefaults(): void {
    for (const field of this.advancedFields) {
      this.form.controls[field.name].setValue(DEFAULT_SETTINGS[field.name]);
    }
  }

  // A number field of the Advanced tab: starts at its default and must be a whole number within its range.
  private createAdvancedControl(name: AdvancedFieldName): FormControl<number | null> {
    const field = ADVANCED_FIELDS.find((advancedField) => advancedField.name === name)!;
    return this.formBuilder.control<number | null>(DEFAULT_SETTINGS[name], [
      Validators.required,
      Validators.min(field.min),
      Validators.max(field.max),
      Validators.pattern(/^\d+$/),
    ]);
  }

  // A percentage field (the GST rate): a number from 0 to 40, with up to two decimals.
  private createPercentControl(startValue: number): FormControl<number | null> {
    return this.formBuilder.control<number | null>(startValue, [
      Validators.required,
      Validators.min(0),
      Validators.max(40),
      Validators.pattern(/^\d+(\.\d{1,2})?$/),
    ]);
  }

  // Asks "are you sure?" before a saved payment mode or order type is deleted.
  private askBeforeDeleting(kind: string, name: string): Promise<boolean> {
    const shownName = name.trim() === '' ? 'this ' + kind : `"${name.trim()}"`;
    return this.confirmService.ask({
      title: `Delete ${shownName}?`,
      message:
        'Old orders keep it, but Reports will group its past sales under "Other". ' +
        'To hide it without deleting, switch it off instead. The delete happens when you tap Save.',
      confirmLabel: 'Delete',
      isDanger: true,
    });
  }

  // Says what is wrong with the settings, or returns an empty text when they are fine.
  private findProblem(settings: Settings): string {
    const activePaymentModes = settings.paymentModes.filter((mode) => mode.isActive);
    const activeOrderTypes = settings.orderTypes.filter((type) => type.isActive);

    if (activePaymentModes.length === 0) {
      return 'Keep at least one payment mode active.';
    }
    if (activeOrderTypes.length === 0) {
      return 'Keep at least one order type active.';
    }
    if (hasDuplicateNames(activePaymentModes.map((mode) => mode.name))) {
      return 'Two active payment modes have the same name.';
    }
    if (hasDuplicateNames(activeOrderTypes.map((type) => type.name))) {
      return 'Two active order types have the same name.';
    }
    if (hasDuplicateNames(settings.voidReasons)) {
      return 'Two void reasons have the same name.';
    }
    if (
      settings.voidReasons.some(
        (reason) => reason.toLowerCase() === OTHER_VOID_REASON.toLowerCase(),
      )
    ) {
      return `"${OTHER_VOID_REASON}" is always offered last, so it does not need to be in the list.`;
    }
    return '';
  }

  // Turns what is typed in the form into settings (trimmed, with empty charges as 0).
  private toSettings(values: FormValues): Settings {
    return {
      outletName: values.outletName.trim(),
      tagline: values.tagline.trim(),
      address: values.address.trim(),
      phone: values.phone.trim(),
      fssaiNumber: values.fssaiNumber.trim(),
      gstin: values.gstin.trim(),
      gstEnabled: values.gstEnabled,
      gstPercent: values.gstPercent ?? DEFAULT_SETTINGS.gstPercent,
      pricesIncludeGst: values.pricesIncludeGst,
      receiptFooter: values.receiptFooter.trim(),
      printItemDescriptions: values.printItemDescriptions,
      printAfterOrder: values.printAfterOrder,
      firstOrderNumber: values.firstOrderNumber ?? DEFAULT_SETTINGS.firstOrderNumber,
      receiptWidth: values.receiptWidth ?? DEFAULT_SETTINGS.receiptWidth,
      tearGapLines: values.tearGapLines ?? DEFAULT_SETTINGS.tearGapLines,
      endBlankLines: values.endBlankLines ?? DEFAULT_SETTINGS.endBlankLines,
      maxReportDays: values.maxReportDays ?? DEFAULT_SETTINGS.maxReportDays,
      readWarningPercent: values.readWarningPercent ?? DEFAULT_SETTINGS.readWarningPercent,
      counterCanVoid: values.counterCanVoid,
      voidReasons: values.voidReasons.map((reason) => reason.trim()),
      paymentModes: values.paymentModes.map((mode) => ({
        id: mode.id,
        name: mode.name.trim(),
        isActive: mode.isActive,
      })),
      orderTypes: values.orderTypes.map((type) => ({
        id: type.id,
        name: type.name.trim(),
        charge: type.charge ?? 0,
        isActive: type.isActive,
      })),
    };
  }

  // Puts the saved settings into the form, including one row per payment mode and order type.
  private fillForm(settings: Settings): void {
    this.form.controls.voidReasons.clear();
    for (const voidReason of settings.voidReasons) {
      this.form.controls.voidReasons.push(this.createVoidReasonRow(voidReason));
    }

    this.form.controls.paymentModes.clear();
    for (const paymentMode of settings.paymentModes) {
      this.form.controls.paymentModes.push(this.createPaymentModeRow(paymentMode));
    }

    this.form.controls.orderTypes.clear();
    for (const orderType of settings.orderTypes) {
      this.form.controls.orderTypes.push(this.createOrderTypeRow(orderType));
    }

    this.form.reset(settings);
    this.updateRateFields();
  }

  // Switches the GST rate field on or off to match its toggle.
  // A switched-off field is not checked, so a half-typed rate there cannot block Save.
  private updateRateFields(): void {
    this.setFieldAvailable(this.form.controls.gstPercent, this.form.controls.gstEnabled.value);
  }

  private setFieldAvailable(control: FormControl<number | null>, isAvailable: boolean): void {
    if (isAvailable && control.disabled) {
      control.enable({ emitEvent: false });
    }
    if (!isAvailable && control.enabled) {
      control.disable({ emitEvent: false });
    }
  }

  private createVoidReasonRow(voidReason: string): FormControl<string> {
    return this.formBuilder.control(voidReason, Validators.required);
  }

  private createPaymentModeRow(paymentMode: PaymentModeOption): PaymentModeRow {
    return this.formBuilder.group({
      id: [paymentMode.id],
      name: [paymentMode.name, Validators.required],
      isActive: [paymentMode.isActive],
    });
  }

  private createOrderTypeRow(orderType: OrderTypeOption): OrderTypeRow {
    return this.formBuilder.group({
      id: [orderType.id],
      name: [orderType.name, Validators.required],
      charge: this.formBuilder.control<number | null>(orderType.charge, [
        Validators.required,
        Validators.pattern('^[0-9]+$'), // whole rupees only
      ]),
      isActive: [orderType.isActive],
    });
  }

  // Swaps a row with its neighbour above (-1) or below (1). Does nothing at the ends of the list.
  private moveRow(rows: FormArray, index: number, direction: number) {
    const newIndex = index + direction;
    if (newIndex < 0 || newIndex >= rows.length) {
      return;
    }
    const row = rows.controls[index];
    rows.removeAt(index);
    rows.insert(newIndex, row);
  }
}

// True when two names are the same, ignoring capital letters.
function hasDuplicateNames(names: string[]): boolean {
  const lowerCaseNames = names.map((name) => name.toLowerCase());
  return new Set(lowerCaseNames).size !== lowerCaseNames.length;
}
