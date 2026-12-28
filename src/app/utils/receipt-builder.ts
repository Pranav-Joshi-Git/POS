import { Order, OrderLine, isVoided } from '../models/order.model';
import { Settings } from '../models/settings.model';
import { formatIstDate, formatIstTime } from './ist-date';

// Builds everything that is printed for one order: the kitchen slip, a gap to tear along,
// then the customer bill. Every line is at most settings.receiptWidth characters.
export function buildReceipt(order: Order, settings: Settings): string {
  const width = settings.receiptWidth;
  const tearLine = fillAround(' TEAR HERE ', width);
  const tearGap = [...blankLines(settings.tearGapLines), tearLine, ...blankLines(2)];
  const allLines = [...buildKotLines(order, width), ...tearGap, ...buildBillLines(order, settings)];

  // The final newline ends the last blank line.
  return allLines.join('\n') + '\n';
}

// The kitchen slip (KOT): order number, type, time and the items to make, with no prices.
export function buildKotLines(order: Order, width: number): string[] {
  const createdAt = new Date(order.createdAt);
  const orderTypeLabel = order.orderTypeName.toUpperCase();

  const lines = [
    center('** KITCHEN KOT **', width),
    ...centerText(`ORDER #${order.orderNumber} [${orderTypeLabel}]`, width),
    center(`${formatIstDate(createdAt)} ${formatIstTime(createdAt)}`, width),
    '-'.repeat(width),
  ];

  for (const orderLine of order.lines) {
    lines.push(...wrapWithPrefix(`${orderLine.quantity} x `, orderLine.name, width));
  }
  return lines;
}

// The customer bill: outlet details, order info, items with prices, charges, total and footer.
export function buildBillLines(order: Order, settings: Settings): string[] {
  const width = settings.receiptWidth;
  const dashLine = '-'.repeat(width);
  const createdAt = new Date(order.createdAt);
  const lines: string[] = [];

  // A cancelled order is clearly marked.
  if (isVoided(order)) {
    lines.push(center('*** VOID ***', width));
  }

  // Header: outlet details
  lines.push(center(settings.outletName.toUpperCase(), width));
  lines.push(...centerText(settings.tagline, width));
  lines.push(...centerText(settings.address, width));
  if (settings.phone !== '') {
    lines.push(center(`Ph: ${settings.phone}`, width));
  }
  if (settings.gstin !== '') {
    lines.push(center(`GSTIN: ${settings.gstin}`, width));
  }
  if (settings.fssaiNumber !== '') {
    lines.push(center(`FSSAI: ${settings.fssaiNumber}`, width));
  }
  lines.push(dashLine);

  // Order info
  lines.push(`Order #${order.orderNumber}`);
  lines.push(`${formatIstDate(createdAt)} ${formatIstTime(createdAt)}`);
  lines.push(...wrapText(`Payment: ${order.paymentModeName}`, width));
  lines.push(dashLine);

  // Items
  for (const orderLine of order.lines) {
    lines.push(...buildItemLines(orderLine, width));
  }
  lines.push(dashLine);

  // Totals
  if (order.extraCharge > 0) {
    lines.push(leftAndRight(`${order.orderTypeName} Charge`, `Rs.${order.extraCharge}`, width));
  }
  lines.push(leftAndRight('GRAND TOTAL', `Rs.${order.total}`, width));
  lines.push(dashLine);

  // Footer, then empty lines so the text clears the printer's tear bar
  lines.push(...centerText(settings.receiptFooter, width));
  lines.push(...blankLines(settings.endBlankLines));

  return lines;
}

// One item on the bill: "2x Name        Rs.130". A long name wraps onto more lines.
function buildItemLines(orderLine: OrderLine, width: number): string[] {
  const prefix = `${orderLine.quantity}x `;
  const amount = `Rs.${orderLine.quantity * orderLine.unitPrice}`;

  // Room left for the name once the quantity, amount and one space are taken out.
  const nameWidth = Math.max(width - prefix.length - amount.length - 1, 8);
  const nameLines = wrapText(orderLine.name, nameWidth);

  // The amount goes on the first line; later lines are indented under the name.
  const lines = [leftAndRight(prefix + nameLines[0], amount, width)];
  for (const nameLine of nameLines.slice(1)) {
    lines.push(' '.repeat(prefix.length) + nameLine);
  }
  return lines;
}

// Puts `left` at the start of the line and `right` at the end, e.g. "GRAND TOTAL        Rs.170".
// A left side that is too long is cut, so the line never goes past the paper.
function leftAndRight(left: string, right: string, width: number): string {
  const roomForLeft = Math.max(width - right.length - 1, 0);
  const shownLeft = left.slice(0, roomForLeft);
  const gap = Math.max(width - shownLeft.length - right.length, 1);
  return shownLeft + ' '.repeat(gap) + right;
}

// Centres one short line of text.
function center(text: string, width: number): string {
  if (text.length >= width) {
    return text;
  }
  const spaceOnLeft = Math.floor((width - text.length) / 2);
  return ' '.repeat(spaceOnLeft) + text;
}

// Centres text that may be long or have several lines (like an address). Empty text gives no lines.
function centerText(text: string, width: number): string[] {
  const lines: string[] = [];
  for (const paragraph of text.split('\n')) {
    if (paragraph.trim() === '') {
      continue;
    }
    for (const wrappedLine of wrapText(paragraph.trim(), width)) {
      lines.push(center(wrappedLine, width));
    }
  }
  return lines;
}

// "2 x Name" where a long name continues on the next lines, lined up under the first letter of the name.
function wrapWithPrefix(prefix: string, text: string, width: number): string[] {
  const nameLines = wrapText(text, width - prefix.length);
  return nameLines.map((nameLine, index) =>
    index === 0 ? prefix + nameLine : ' '.repeat(prefix.length) + nameLine,
  );
}

// Splits text into lines of at most `width` characters, breaking between words.
// A single word longer than a whole line is cut.
function wrapText(text: string, width: number): string[] {
  const lines: string[] = [];
  let currentLine = '';

  for (const word of text.split(/\s+/)) {
    let remaining = word;

    // Cut a word that cannot fit on any line.
    while (remaining.length > width) {
      if (currentLine !== '') {
        lines.push(currentLine);
        currentLine = '';
      }
      lines.push(remaining.slice(0, width));
      remaining = remaining.slice(width);
    }

    if (remaining === '') {
      continue;
    }

    if (currentLine === '') {
      currentLine = remaining;
    } else if (currentLine.length + 1 + remaining.length <= width) {
      currentLine += ' ' + remaining;
    } else {
      lines.push(currentLine);
      currentLine = remaining;
    }
  }

  if (currentLine !== '') {
    lines.push(currentLine);
  }
  return lines.length > 0 ? lines : [''];
}

// Fills a line of the given width with dashes on both sides of the text, e.g. "---- TEAR HERE ----".
function fillAround(text: string, width: number): string {
  const dashesLeft = Math.floor((width - text.length) / 2);
  const dashesRight = width - text.length - dashesLeft;
  return '-'.repeat(Math.max(dashesLeft, 0)) + text + '-'.repeat(Math.max(dashesRight, 0));
}

// A list of empty lines.
function blankLines(count: number): string[] {
  return new Array<string>(count).fill('');
}
