import { Order, isVoided } from '../models/order.model';
import { formatIstTime } from './ist-date';

// The column headings of the orders file.
const HEADINGS = [
  'Order no',
  'Date',
  'Time',
  'Order type',
  'Payment',
  'Items',
  'Subtotal',
  'Extra charge',
  'Taxable value',
  'CGST',
  'SGST',
  'Round off',
  'Total',
  'Status',
  'Void reason',
  'Billed by',
  'Voided by',
];

// Turns orders into the text of a CSV file (opens in Excel or Google Sheets), one row per order.
// Voided orders are included and marked, so the file matches the books.
export function buildOrdersCsv(orders: Order[]): string {
  const rows = orders.map((order) => [
    order.orderNumber,
    order.isoDate,
    formatIstTime(new Date(order.createdAt)),
    order.orderTypeName,
    order.paymentModeName,
    order.lines.map((line) => `${line.quantity} x ${line.name}`).join('; '),
    order.subtotal,
    order.extraCharge,
    order.gst?.taxableAmount ?? 0,
    order.gst?.cgst ?? 0,
    order.gst?.sgst ?? 0,
    order.roundOff ?? 0,
    order.total,
    isVoided(order) ? 'Voided' : 'Sold',
    order.voidReason ?? '',
    order.billedBy ?? '',
    order.voidedBy ?? '',
  ]);

  return [HEADINGS, ...rows].map((row) => row.map(toCsvCell).join(',')).join('\r\n');
}

// Writes one value as a CSV cell: quoted when it has a comma, quote or line break.
// A text that starts with = + - or @ gets a ' in front so a spreadsheet never runs it as a formula.
function toCsvCell(value: string | number): string {
  let text = String(value);
  if (typeof value === 'string' && /^[=+\-@]/.test(text)) {
    text = "'" + text;
  }
  if (/[",\r\n]/.test(text)) {
    text = '"' + text.replaceAll('"', '""') + '"';
  }
  return text;
}
