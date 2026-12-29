import { Order, isVoided } from '../models/order.model';
import {
  CategorySales,
  DaySales,
  GroupSales,
  ItemSales,
  Report,
  VoidReasonCount,
} from '../models/report.model';
import { listDaysInRange } from './date-range';

// How many items the "top items" list shows.
const TOP_ITEM_COUNT = 10;

// Works out all the numbers on the Reports screen from the orders of a range.
// Voided orders are left out of sales and counted in their own numbers.
export function buildReport(orders: Order[], fromIsoDate: string, toIsoDate: string): Report {
  const report: Report = {
    sales: 0,
    orderCount: 0,
    averageOrderValue: 0,
    paymentSales: [],
    orderTypeSales: [],
    extraCharges: 0,
    cgst: 0,
    sgst: 0,
    voidedCount: 0,
    voidedValue: 0,
    voidReasons: [],
    topItems: [],
    categorySales: [],
    days: [],
  };

  // Every day starts at zero, so days with no orders still show in the chart.
  const salesByDay = new Map<string, DaySales>();
  for (const isoDate of listDaysInRange(fromIsoDate, toIsoDate)) {
    salesByDay.set(isoDate, { isoDate, sales: 0, orderCount: 0 });
  }

  const itemsByName = new Map<string, ItemSales>();
  const reasonsByName = new Map<string, VoidReasonCount>();
  const salesByCategory = new Map<string, CategorySales>();
  const salesByPaymentMode = new Map<string, GroupSales>();
  const salesByOrderType = new Map<string, GroupSales>();

  for (const order of orders) {
    if (isVoided(order)) {
      addVoidedOrder(report, reasonsByName, order);
      continue;
    }

    report.sales += order.total;
    report.orderCount += 1;

    report.extraCharges += order.extraCharge;
    if (order.gst) {
      report.cgst += order.gst.cgst;
      report.sgst += order.gst.sgst;
    }
    addGroupSale(salesByPaymentMode, order.paymentMode, order.paymentModeName, order.total);
    addGroupSale(salesByOrderType, order.orderType, order.orderTypeName, order.total);

    const day = salesByDay.get(order.isoDate);
    if (day) {
      day.sales += order.total;
      day.orderCount += 1;
    }

    for (const line of order.lines) {
      const lineAmount = line.quantity * line.unitPrice;
      addItemSale(itemsByName, line.name, line.quantity, lineAmount);
      addCategorySale(salesByCategory, line.category, lineAmount);
    }
  }

  if (report.orderCount > 0) {
    report.averageOrderValue = Math.round(report.sales / report.orderCount);
  }
  // Adding amounts with paise can leave tiny errors (like 3.4999999), so keep two decimals.
  report.cgst = roundToPaise(report.cgst);
  report.sgst = roundToPaise(report.sgst);
  report.voidReasons = [...reasonsByName.values()].sort((a, b) => b.count - a.count);
  report.topItems = [...itemsByName.values()]
    .sort((a, b) => b.quantity - a.quantity || b.amount - a.amount)
    .slice(0, TOP_ITEM_COUNT);
  report.paymentSales = sortBiggestFirst(salesByPaymentMode);
  report.orderTypeSales = sortBiggestFirst(salesByOrderType);
  report.categorySales = [...salesByCategory.values()].sort((a, b) => b.amount - a.amount);
  report.days = [...salesByDay.values()];

  return report;
}

// Rounds an amount of rupees to two decimals (whole paise).
function roundToPaise(amount: number): number {
  return Math.round(amount * 100) / 100;
}

// Counts a voided order in the voided numbers and under its reason.
function addVoidedOrder(
  report: Report,
  reasonsByName: Map<string, VoidReasonCount>,
  order: Order,
): void {
  report.voidedCount += 1;
  report.voidedValue += order.total;

  const reason = getReasonGroup(order.voidReason);
  const existing = reasonsByName.get(reason) ?? { reason, count: 0, value: 0 };
  existing.count += 1;
  existing.value += order.total;
  reasonsByName.set(reason, existing);
}

// "Other: spilled on the way" is grouped under "Other". An empty reason becomes "No reason".
function getReasonGroup(voidReason: string | undefined): string {
  if (!voidReason) {
    return 'No reason';
  }
  if (voidReason.startsWith('Other')) {
    return 'Other';
  }
  return voidReason;
}

// Adds a sold line to the running total of its item.
function addItemSale(
  itemsByName: Map<string, ItemSales>,
  name: string,
  quantity: number,
  amount: number,
): void {
  const existing = itemsByName.get(name) ?? { name, quantity: 0, amount: 0 };
  existing.quantity += quantity;
  existing.amount += amount;
  itemsByName.set(name, existing);
}

// Adds a sold line to the running total of its category. No category is grouped as "Uncategorised".
function addCategorySale(
  salesByCategory: Map<string, CategorySales>,
  category: string | undefined,
  amount: number,
): void {
  const name = category ? category : 'Uncategorised';
  const existing = salesByCategory.get(name) ?? { category: name, amount: 0 };
  existing.amount += amount;
  salesByCategory.set(name, existing);
}

// Adds an order's total to the running total of its payment mode or order type.
function addGroupSale(
  salesById: Map<string, GroupSales>,
  id: string,
  name: string,
  amount: number,
): void {
  const existing = salesById.get(id) ?? { id, name, amount: 0 };
  existing.amount += amount;
  salesById.set(id, existing);
}

// The values of a map as a list, biggest amount first.
function sortBiggestFirst(salesById: Map<string, GroupSales>): GroupSales[] {
  return [...salesById.values()].sort((a, b) => b.amount - a.amount);
}
