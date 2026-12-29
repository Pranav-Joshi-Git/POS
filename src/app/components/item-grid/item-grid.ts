import { CurrencyPipe } from '@angular/common';
import { Component, input, output } from '@angular/core';
import { MenuItem } from '../../models/menu-item.model';
import { CategoryTone, getCategoryTone } from '../../utils/category-tones';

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

  protected readonly inCartClasses =
    'border-brand-orange bg-brand-orange/5 shadow-soft dark:bg-panel-dark';
  protected readonly notInCartClasses =
    'border-transparent bg-panel shadow-soft hover:border-brand-orange/60 disabled:hover:border-transparent dark:bg-panel-dark';

  // The colours of an item's category (neutral for an item with no category).
  protected getTone(category: string): CategoryTone {
    return getCategoryTone(category, this.allCategories());
  }

  // How many of this item are in the cart (0 if none).
  protected getQuantity(itemId: string): number {
    return this.quantities()[itemId] ?? 0;
  }
}
