import { CurrencyPipe } from '@angular/common';
import { Component, computed, input, signal } from '@angular/core';
import { DaySales } from '../../models/report.model';

const MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

// How many labels to aim for under the bars, so they never touch each other.
const TARGET_LABEL_COUNT = 6;

// One bar of the chart, with everything the template needs.
interface Bar {
  isoDate: string;
  dateText: string; // e.g. "28 Dec"
  sales: number;
  orderCount: number;
  heightPercent: number;
  isPeak: boolean; // the best day, which gets its value written above the bar
  showDateLabel: boolean;
  tooltipPosition: string; // keeps the tooltip inside the chart at the left and right edges
}

// A grid line with its value on the left.
interface Tick {
  text: string;
  percent: number; // height from the bottom
}

// Daily sales as columns, with a table view of the same numbers.
// Hover (or tap) a column to see the day's sales and order count.
@Component({
  selector: 'app-sales-chart',
  imports: [CurrencyPipe],
  templateUrl: './sales-chart.html',
})
export class SalesChart {
  readonly days = input.required<DaySales[]>();

  protected readonly isTableShown = signal(false);

  // The top of the chart: the best day, rounded up to a clean number (e.g. 1,830 becomes 2,000).
  private readonly chartTop = computed(() => {
    const bestDay = Math.max(0, ...this.days().map((day) => day.sales));
    return roundUpToCleanNumber(bestDay);
  });

  // Grid lines at 0, half and the top.
  protected readonly ticks = computed<Tick[]>(() => {
    const top = this.chartTop();
    return [0, top / 2, top].map((value) => ({
      text: formatAxisValue(value),
      percent: (value / top) * 100,
    }));
  });

  protected readonly bars = computed<Bar[]>(() => {
    const days = this.days();
    const top = this.chartTop();
    const bestSales = Math.max(0, ...days.map((day) => day.sales));
    const labelStep = Math.ceil(days.length / TARGET_LABEL_COUNT);

    return days.map((day, index) => ({
      isoDate: day.isoDate,
      dateText: formatDayText(day.isoDate),
      sales: day.sales,
      orderCount: day.orderCount,
      heightPercent: (day.sales / top) * 100,
      isPeak: day.sales > 0 && day.sales === bestSales && days.length > 1,
      showDateLabel: index % labelStep === 0,
      tooltipPosition: getTooltipPosition(index, days.length),
    }));
  });

  // Switches between the chart and the table.
  protected toggleTable(): void {
    this.isTableShown.update((isShown) => !isShown);
  }
}

// Rounds up to 1, 2 or 5 times a power of ten: 730 becomes 1,000 and 1,830 becomes 2,000.
function roundUpToCleanNumber(value: number): number {
  if (value <= 0) {
    return 100;
  }
  const powerOfTen = Math.pow(10, Math.floor(Math.log10(value)));
  for (const step of [1, 2, 5, 10]) {
    if (value <= step * powerOfTen) {
      return step * powerOfTen;
    }
  }
  return 10 * powerOfTen;
}

// Axis numbers in full under 10,000 and as 10K above, one style per axis.
function formatAxisValue(value: number): string {
  if (value >= 10000) {
    return `${value / 1000}K`;
  }
  return String(value);
}

// "2026-12-28" becomes "28 Dec".
function formatDayText(isoDate: string): string {
  const [, month, day] = isoDate.split('-').map(Number);
  return `${day} ${MONTH_NAMES[month - 1]}`;
}

// Columns near the left edge show their tooltip to the right, and near the right edge to the left.
function getTooltipPosition(index: number, dayCount: number): string {
  if (index < dayCount * 0.25) {
    return 'left-0';
  }
  if (index > dayCount * 0.75) {
    return 'right-0';
  }
  return 'left-1/2 -translate-x-1/2';
}
