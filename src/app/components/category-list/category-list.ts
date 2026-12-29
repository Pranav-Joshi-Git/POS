import { Component, input, output } from '@angular/core';
import { CategoryTone, getCategoryTone } from '../../utils/category-tones';

// Vertical list of categories on the left of the billing screen.
@Component({
  selector: 'app-category-list',
  templateUrl: './category-list.html',
  host: { class: 'block min-h-0' },
})
export class CategoryList {
  readonly categories = input.required<string[]>();
  readonly selected = input.required<string>();
  // How many items each category has, by category name ("All" included).
  readonly counts = input<Record<string, number>>({});
  readonly categorySelected = output<string>();

  // The first entry is "All"; it has no colour of its own.
  protected readonly allSelectedClasses =
    'bg-brand-orange/15 text-brand-red dark:text-brand-orange';
  protected readonly normalClasses =
    'text-ink/70 hover:bg-ink/5 dark:text-ink-dark/70 dark:hover:bg-white/10';

  // The colours of the category at this position in the list (nothing for "All" at position 0).
  protected getTone(position: number): CategoryTone | null {
    if (position === 0) {
      return null;
    }
    const realCategories = this.categories().slice(1);
    return getCategoryTone(this.categories()[position], realCategories);
  }

  // The classes of a category button.
  protected getButtonClasses(position: number): string {
    const isSelected = this.categories()[position] === this.selected();
    if (!isSelected) {
      return this.normalClasses;
    }
    return this.getTone(position)?.chip ?? this.allSelectedClasses;
  }
}
