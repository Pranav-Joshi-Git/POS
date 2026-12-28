import { Component, input, output } from '@angular/core';

// Vertical list of categories on the left of the billing screen.
@Component({
  selector: 'app-category-list',
  templateUrl: './category-list.html',
  host: { class: 'block min-h-0' },
})
export class CategoryList {
  readonly categories = input.required<string[]>();
  readonly selected = input.required<string>();
  readonly categorySelected = output<string>();

  protected readonly selectedClasses = 'bg-brand-orange/15 text-brand-red dark:text-brand-orange';
  protected readonly normalClasses =
    'text-ink/70 hover:bg-ink/5 dark:text-ink-dark/70 dark:hover:bg-white/10';
}
