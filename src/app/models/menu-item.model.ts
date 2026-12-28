// One sellable item on the menu.
export interface MenuItem {
  id: string;
  category: string;
  name: string;
  description: string;
  price: number; // in rupees, whole numbers only
  available: boolean; // false = sold out today; shown greyed out on the billing screen
}
