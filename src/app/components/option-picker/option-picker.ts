import { Component, computed, input, output } from '@angular/core';

export interface PickerOption<T extends string> {
  value: T;
  label: string;
  hint?: string; // small extra text under the label, e.g. "+₹5"
}

// A row of buttons where exactly one is selected, with an optional heading.
// Used for the order type (Dine-In, Takeaway, ...) and the payment mode.
@Component({
  selector: 'app-option-picker',
  template: `
    @if (label()) {
      <p class="mb-2 text-xs font-bold tracking-wide text-ink/50 uppercase dark:text-ink-dark/50">
        {{ label() }}
      </p>
    }
    <div
      class="grid gap-2"
      [style.grid-template-columns]="'repeat(' + columnCount() + ', minmax(0, 1fr))'"
    >
      @for (option of options(); track option.value) {
        <button
          type="button"
          (click)="selectedChange.emit(option.value)"
          [class]="option.value === selected() ? selectedClasses : normalClasses"
          class="flex min-h-12 flex-wrap items-center justify-center gap-x-1.5 rounded-xl border-2 px-2 py-1 text-center font-bold"
        >
          <span>{{ option.label }}</span>
          @if (option.hint) {
            <span class="text-xs font-semibold opacity-70">{{ option.hint }}</span>
          }
        </button>
      }
    </div>
  `,
})
export class OptionPicker<T extends string> {
  readonly label = input<string>(); // optional heading above the buttons
  readonly options = input.required<PickerOption<T>[]>();
  readonly selected = input.required<T>();
  readonly selectedChange = output<T>();

  // Up to three buttons in a row. More than that go on the next row.
  protected readonly columnCount = computed(() => Math.min(this.options().length, 3));

  protected readonly selectedClasses =
    'border-brand-orange bg-brand-orange/15 text-brand-red dark:text-brand-orange';
  protected readonly normalClasses =
    'border-line text-ink/70 hover:bg-ink/5 dark:border-line-dark dark:text-ink-dark/70 dark:hover:bg-white/10';
}
