import { CurrencyPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { DatePicker } from '../../components/date-picker/date-picker';
import { SalesChart } from '../../components/sales-chart/sales-chart';
import { ShareChart } from '../../components/share-chart/share-chart';
import { Order } from '../../models/order.model';
import { Report, ShareSlice } from '../../models/report.model';
import { MenuService } from '../../services/menu.service';
import { OrderService } from '../../services/order.service';
import { SettingsService } from '../../services/settings.service';
import { downloadTextFile } from '../../utils/download-file';
import { buildOrdersCsv } from '../../utils/orders-csv';
import { addDaysToIsoDate, getFirstDayOfMonth, getRangeError } from '../../utils/date-range';
import { getIstIsoDate } from '../../utils/ist-date';
import { buildReport } from '../../utils/report-builder';
import { buildShareSlices } from '../../utils/share-slices';

// A quick choice above the report, like "Last 7 days".
interface RangePreset {
  label: string;
  fromIsoDate: string;
  toIsoDate: string;
}

// Reports screen: sales numbers for a range of days (the limit is set in Settings).
@Component({
  selector: 'app-reports-page',
  imports: [CurrencyPipe, DatePicker, SalesChart, ShareChart],
  templateUrl: './reports-page.html',
  host: { class: 'block h-full overflow-y-auto' },
})
export class ReportsPage {
  private readonly orderService = inject(OrderService);
  private readonly menuService = inject(MenuService);
  private readonly settingsService = inject(SettingsService);

  // Today in IST. A day after this cannot be picked.
  protected readonly todayIsoDate = getIstIsoDate(new Date());

  protected readonly fromDate = signal(addDaysToIsoDate(this.todayIsoDate, -6));
  protected readonly toDate = signal(this.todayIsoDate);

  protected readonly report = signal<Report | null>(null);
  private readonly loadedOrders = signal<Order[]>([]); // the orders behind the report, for the download
  protected readonly isLoading = signal(true);
  protected readonly errorMessage = signal('');

  // Says what is wrong with the picked days (empty when they are fine).
  protected readonly rangeError = computed(() =>
    getRangeError(this.fromDate(), this.toDate(), this.settingsService.settings().maxReportDays),
  );

  // The quick choices above the report.
  protected readonly presets: RangePreset[] = [
    { label: 'Today', fromIsoDate: this.todayIsoDate, toIsoDate: this.todayIsoDate },
    {
      label: 'Yesterday',
      fromIsoDate: addDaysToIsoDate(this.todayIsoDate, -1),
      toIsoDate: addDaysToIsoDate(this.todayIsoDate, -1),
    },
    {
      label: 'Last 7 days',
      fromIsoDate: addDaysToIsoDate(this.todayIsoDate, -6),
      toIsoDate: this.todayIsoDate,
    },
    {
      label: 'This month',
      fromIsoDate: getFirstDayOfMonth(this.todayIsoDate),
      toIsoDate: this.todayIsoDate,
    },
  ];

  // Sales by payment mode. A mode keeps its colour by its place in the Settings list.
  protected readonly paymentSlices = computed<ShareSlice[]>(() => {
    const report = this.report();
    if (report === null) {
      return [];
    }
    const known = this.settingsService
      .settings()
      .paymentModes.map((mode) => ({ key: mode.id, label: mode.name }));
    const sold = report.paymentSales.map((sales) => ({ key: sales.id, amount: sales.amount }));
    return buildShareSlices(known, sold);
  });

  // Sales by order type. A type keeps its colour by its place in the Settings list.
  protected readonly orderTypeSlices = computed<ShareSlice[]>(() => {
    const report = this.report();
    if (report === null) {
      return [];
    }
    const known = this.settingsService
      .settings()
      .orderTypes.map((orderType) => ({ key: orderType.id, label: orderType.name }));
    const sold = report.orderTypeSales.map((sales) => ({ key: sales.id, amount: sales.amount }));
    return buildShareSlices(known, sold);
  });

  // Sales by menu category. A category keeps its colour by its place in the menu.
  protected readonly categorySlices = computed<ShareSlice[]>(() => {
    const report = this.report();
    if (report === null) {
      return [];
    }
    const known = this.menuService
      .categories()
      .map((category) => ({ key: category, label: category }));
    const sold = report.categorySales.map((sales) => ({
      key: sales.category,
      amount: sales.amount,
    }));
    return buildShareSlices(known, sold);
  });

  constructor() {
    this.loadReport();
  }

  // Called when a quick choice is tapped.
  protected onPresetChosen(preset: RangePreset): void {
    this.fromDate.set(preset.fromIsoDate);
    this.toDate.set(preset.toIsoDate);
    this.loadReport();
  }

  // Whether a quick choice matches the days now picked (used to highlight it).
  protected isPresetSelected(preset: RangePreset): boolean {
    return preset.fromIsoDate === this.fromDate() && preset.toIsoDate === this.toDate();
  }

  // Called when the first day is picked in the calendar.
  protected onFromDateChanged(isoDate: string): void {
    this.fromDate.set(isoDate);
    this.loadReport();
  }

  // Called when the last day is picked in the calendar.
  protected onToDateChanged(isoDate: string): void {
    this.toDate.set(isoDate);
    this.loadReport();
  }

  // Called when "Download orders" is tapped: saves the orders of the shown days as a CSV file.
  // It uses the orders already loaded for the report, so it costs no extra database reads.
  protected onDownloadOrders(): void {
    const fileName = `crunchx-orders-${this.fromDate()}-to-${this.toDate()}.csv`;
    downloadTextFile(fileName, '\uFEFF' + buildOrdersCsv(this.loadedOrders()), 'text/csv');
  }

  // Reads the orders of the picked days and works out the report. Does nothing while the range is wrong.
  protected async loadReport(): Promise<void> {
    if (this.rangeError() !== '') {
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set('');

    try {
      const orders = await this.orderService.getOrdersBetween(this.fromDate(), this.toDate());
      this.loadedOrders.set(orders);
      this.report.set(buildReport(orders, this.fromDate(), this.toDate()));
    } catch (error) {
      const text = error instanceof Error ? error.message : 'Could not load the report.';
      this.errorMessage.set(text);
    } finally {
      this.isLoading.set(false);
    }
  }
}
