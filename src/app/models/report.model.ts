// Sales of one day, for the chart.
export interface DaySales {
  isoDate: string; // e.g. "2026-12-28"
  sales: number;
  orderCount: number;
}

// How much of one item was sold.
export interface ItemSales {
  name: string;
  quantity: number;
  amount: number;
}

// Sales of one payment mode or one order type.
export interface GroupSales {
  id: string; // the id of the payment mode or order type
  name: string; // its name on the orders
  amount: number;
}

// How much was sold from one menu category (items only, without takeaway charges).
export interface CategorySales {
  category: string; // "Uncategorised" for items without a category and for older orders
  amount: number;
}

// How many orders were voided for one reason, and what they were worth.
export interface VoidReasonCount {
  reason: string;
  count: number;
  value: number;
}

// Everything the Reports screen shows for a range of days.
// Sales do not include voided orders; those are counted separately.
export interface Report {
  sales: number;
  orderCount: number;
  averageOrderValue: number;
  paymentSales: GroupSales[]; // sales by payment mode, biggest first
  orderTypeSales: GroupSales[]; // sales by order type, biggest first
  extraCharges: number; // total of the order type charges collected (already part of the sales)
  cgst: number; // CGST collected on the orders of the range (already part of the sales)
  sgst: number; // SGST collected on the orders of the range (already part of the sales)
  voidedCount: number;
  voidedValue: number;
  voidReasons: VoidReasonCount[];
  topItems: ItemSales[];
  categorySales: CategorySales[]; // biggest first
  days: DaySales[]; // every day of the range, including days with no orders
}

// One part of a ring chart.
export interface ShareSlice {
  label: string;
  amount: number;
  colourSlot: number; // 1 to 6 picks a colour from styles.css; 0 is the grey "other" colour
}
