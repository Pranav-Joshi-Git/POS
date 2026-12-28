import { Component, ElementRef, computed, inject, input, output, signal } from '@angular/core';
import { CalendarCell, buildMonthCells, toIsoDate } from '../../utils/calendar-days';
import { formatIstDate, getIstIsoDate } from '../../utils/ist-date';

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

// Width of the popup in pixels. Matches w-80 (20rem) in the template.
const POPUP_WIDTH_IN_PIXELS = 320;

const WEEKDAY_NAMES = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

// Shows a date as text. Tapping the calendar icon opens a month popup to pick another day.
// Dates are texts like "2026-12-28". Days after `maxDate` cannot be picked.
@Component({
  selector: 'app-date-picker',
  templateUrl: './date-picker.html',
  host: {
    class: 'relative inline-block',
    '(document:keydown.escape)': 'close()',
    '(document:click)': 'onDocumentClick($event)',
  },
})
export class DatePicker {
  private readonly elementRef = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly value = input.required<string>();
  readonly maxDate = input(''); // empty means any day can be picked
  readonly valueChange = output<string>();

  protected readonly weekdayNames = WEEKDAY_NAMES;
  protected readonly isOpen = signal(false);
  protected readonly alignsRight = signal(true); // popup lines up with the right edge of the box
  protected readonly todayIsoDate = getIstIsoDate(new Date());

  // The month being looked at in the popup (month 0 = January).
  private readonly shownYear = signal(2026);
  private readonly shownMonth = signal(0);

  // The date as printed on bills, e.g. "28-Dec-2026".
  protected readonly displayText = computed(() => {
    // Noon IST is used so the date can never slip to another day.
    return formatIstDate(new Date(`${this.value()}T12:00:00+05:30`));
  });

  protected readonly monthTitle = computed(() => {
    return `${MONTH_NAMES[this.shownMonth()]} ${this.shownYear()}`;
  });

  protected readonly cells = computed(() => buildMonthCells(this.shownYear(), this.shownMonth()));

  // The arrow to the next month is disabled once that month is completely after maxDate.
  protected readonly canGoToNextMonth = computed(() => {
    if (this.maxDate() === '') {
      return true;
    }
    // Date handles the step from December to January of the next year.
    const nextMonth = new Date(Date.UTC(this.shownYear(), this.shownMonth() + 1, 1));
    const firstDayOfNextMonth = toIsoDate(nextMonth.getUTCFullYear(), nextMonth.getUTCMonth(), 1);
    return firstDayOfNextMonth <= this.maxDate();
  });

  // Opens the popup on the month of the current value.
  protected open(): void {
    // Line up with the right edge unless that would push the popup off the left of the screen.
    const boxRight = this.elementRef.nativeElement.getBoundingClientRect().right;
    this.alignsRight.set(boxRight >= POPUP_WIDTH_IN_PIXELS);

    const [year, month] = this.value().split('-').map(Number);
    this.shownYear.set(year);
    this.shownMonth.set(month - 1);
    this.isOpen.set(true);
  }

  // Closes the popup.
  protected close(): void {
    this.isOpen.set(false);
  }

  // Closes the popup when something outside this component is tapped.
  protected onDocumentClick(event: Event): void {
    const tappedInside = this.elementRef.nativeElement.contains(event.target as Node);
    if (!tappedInside) {
      this.close();
    }
  }

  // Moves the popup to the previous or next month.
  protected changeMonth(change: number): void {
    const date = new Date(Date.UTC(this.shownYear(), this.shownMonth() + change, 1));
    this.shownYear.set(date.getUTCFullYear());
    this.shownMonth.set(date.getUTCMonth());
  }

  // Called when a day is tapped.
  protected pickDay(isoDate: string): void {
    this.valueChange.emit(isoDate);
    this.close();
  }

  // True for days after maxDate.
  protected isDisabled(cell: string): boolean {
    return this.maxDate() !== '' && cell > this.maxDate();
  }

  // The day number to show in a square, e.g. "28".
  protected getDayNumber(cell: CalendarCell): string {
    return cell === null ? '' : String(Number(cell.slice(8)));
  }
}
