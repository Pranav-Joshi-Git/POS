import { CurrencyPipe } from '@angular/common';
import { Component, computed, input, output } from '@angular/core';
import { MenuItem } from '../../models/menu-item.model';
import { CategoryTone, getCategoryTone } from '../../utils/category-tones';

// A heading and the items under it.
interface ItemGroup {
  name: string;
  items: MenuItem[];
}

const NO_CATEGORY_NAME = 'No category';

// The list of all menu items on the Menu screen, grouped by category.
// It only shows items and reports taps; the Menu page does the actual changes.
@Component({
  selector: 'app-menu-item-list',
  imports: [CurrencyPipe],
  templateUrl: './menu-item-list.html',
})
export class MenuItemList {
  readonly items = input.required<MenuItem[]>();
  readonly categories = input.required<string[]>();

  readonly editRequested = output<MenuItem>();
  readonly deleteRequested = output<MenuItem>();
  readonly availabilityToggled = output<MenuItem>();

  protected readonly availableClasses = 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300';
  protected readonly soldOutClasses =
    'bg-ink/10 text-ink/60 dark:bg-white/10 dark:text-ink-dark/60';

  // One group per category (in category order), then a "No category" group.
  // Groups with no items are left out.
  protected readonly groups = computed(() => {
    const categoryNames = this.categories();
    const groups: ItemGroup[] = categoryNames.map((name) => ({
      name,
      items: this.items().filter((item) => item.category === name),
    }));

    const itemsWithoutCategory = this.items().filter(
      (item) => !categoryNames.includes(item.category),
    );
    groups.push({ name: NO_CATEGORY_NAME, items: itemsWithoutCategory });

    return groups.filter((group) => group.items.length > 0);
  });

  // The colours of a category, for the dot next to its heading.
  protected getTone(category: string): CategoryTone {
    return getCategoryTone(category, this.categories());
  }
}
