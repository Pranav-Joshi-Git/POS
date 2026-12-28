import { CurrencyPipe } from '@angular/common';
import { Component, input, output } from '@angular/core';
import { MenuItem } from '../../models/menu-item.model';

// Colours used for the strip on the left of each item card. Each category gets its own colour.
const CATEGORY_COLOURS = [
  'bg-brand-red',
  'bg-brand-orange',
  'bg-brand-yellow',
  'bg-rose-400',
  'bg-amber-700',
];

// Grid of item cards in the middle of the billing screen.
// Tapping a card adds one to the cart. Cards already in the cart show their quantity and a minus button.
@Component({
  selector: 'app-item-grid',
  imports: [CurrencyPipe],
  templateUrl: './item-grid.html',
  host: { class: 'block min-h-0' },
})
export class ItemGrid {
  readonly items = input.required<MenuItem[]>();
  readonly allCategories = input.required<string[]>();
  readonly quantities = input.required<Record<string, number>>(); // item id -> quantity in cart
  readonly itemAdded = output<MenuItem>();
  readonly itemRemoved = output<MenuItem>();

  protected readonly inCartClasses = 'border-brand-orange bg-brand-orange/10';
  protected readonly notInCartClasses =
    'border-line bg-surface dark:border-line-dark dark:bg-surface-dark';

  // Picks the strip colour for a category, based on its position in the category list.
  // Items with no category get a neutral grey strip.
  protected getCategoryColour(category: string): string {
    const position = this.allCategories().indexOf(category);
    if (position < 0) {
      return 'bg-ink/20';
    }
    return CATEGORY_COLOURS[position % CATEGORY_COLOURS.length];
  }

  // How many of this item are in the cart (0 if none).
  protected getQuantity(itemId: string): number {
    return this.quantities()[itemId] ?? 0;
  }
}
