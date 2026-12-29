import { CurrencyPipe } from '@angular/common';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MenuItem } from '../../models/menu-item.model';
import { AuthService } from '../../services/auth.service';
import { MenuService } from '../../services/menu.service';
import { CartPanel } from '../../components/cart-panel/cart-panel';
import { CartService } from '../../services/cart.service';
import { CategoryList } from '../../components/category-list/category-list';
import { ItemGrid } from '../../components/item-grid/item-grid';

const ALL_CATEGORIES = 'All';

// Main counter screen: categories on the left, items in the middle, cart on the right.
@Component({
  selector: 'app-billing-page',
  imports: [RouterLink, CurrencyPipe, CategoryList, ItemGrid, CartPanel],
  templateUrl: './billing-page.html',
})
export class BillingPage {
  protected readonly authService = inject(AuthService);
  private readonly menuService = inject(MenuService);
  private readonly cartService = inject(CartService);

  protected readonly selectedCategory = signal(ALL_CATEGORIES);

  // Phones only: true while the cart is open over the item list.
  protected readonly isCartOpen = signal(false);
  protected readonly cartOpenClasses =
    'fixed inset-0 z-40 flex flex-col gap-2 bg-surface p-3 md:static md:z-auto md:block md:bg-transparent md:p-0 dark:bg-surface-dark';

  // Shown on the bar at the bottom of the phone screen.
  protected readonly cartItemCount = computed(() => {
    return this.cartService.lines().reduce((count, line) => count + line.quantity, 0);
  });
  protected readonly cartTotal = computed(() => this.cartService.totals().total);

  protected readonly categories = this.menuService.categories;

  constructor() {
    // After an order is saved (or the cart is cleared) the cart is empty, so go back to the items.
    effect(() => {
      if (this.cartService.lines().length === 0) {
        this.isCartOpen.set(false);
      }
    });
  }

  // True once the menu has loaded and turned out to be empty.
  protected readonly isMenuEmpty = computed(
    () => this.menuService.isLoaded() && this.menuService.items().length === 0,
  );

  // Categories from the menu, with "All" added at the top.
  protected readonly categoryTabs = computed(() => [
    ALL_CATEGORIES,
    ...this.menuService.categories(),
  ]);

  // Number of items in each category, plus the total under "All". Shown next to the names.
  protected readonly categoryCounts = computed(() => {
    const allItems = this.menuService.items();
    const counts: Record<string, number> = { [ALL_CATEGORIES]: allItems.length };
    for (const item of allItems) {
      counts[item.category] = (counts[item.category] ?? 0) + 1;
    }
    return counts;
  });

  // Items to show for the selected category.
  // If the selected category no longer exists (for example it was deleted), all items are shown.
  protected readonly visibleItems = computed(() => {
    const allItems = this.menuService.items();
    const selected = this.selectedCategory();
    const categoryStillExists = this.menuService.categories().includes(selected);

    if (selected === ALL_CATEGORIES || !categoryStillExists) {
      return allItems;
    }
    return allItems.filter((item) => item.category === selected);
  });

  // How many of each item are in the cart, by item id. Used to show badges on the cards.
  protected readonly quantities = computed(() => {
    const quantityByItemId: Record<string, number> = {};
    for (const line of this.cartService.lines()) {
      quantityByItemId[line.item.id] = line.quantity;
    }
    return quantityByItemId;
  });

  // Phones only: opens the cart over the item list.
  protected openCart(): void {
    this.isCartOpen.set(true);
  }

  // Phones only: goes back to the item list.
  protected closeCart(): void {
    this.isCartOpen.set(false);
  }

  // Called when a category is tapped in the list.
  protected onCategorySelected(category: string): void {
    this.selectedCategory.set(category);
  }

  // Called when an item card is tapped: adds one to the cart.
  protected onItemAdded(item: MenuItem): void {
    this.cartService.addItem(item);
  }

  // Called when the minus button on a card is tapped: removes one from the cart.
  protected onItemRemoved(item: MenuItem): void {
    this.cartService.changeQuantity(item.id, -1);
  }
}
