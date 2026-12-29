import { CurrencyPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { DatePicker } from '../../components/date-picker/date-picker';
import { VoidOrderDialog } from '../../components/void-order-dialog/void-order-dialog';
import { Order, isVoided } from '../../models/order.model';
import { AuthService } from '../../services/auth.service';
import { OrderService } from '../../services/order.service';
import { PrintService } from '../../services/print.service';
import { SettingsService } from '../../services/settings.service';
import { formatIstDate, formatIstTime, getIstIsoDate } from '../../utils/ist-date';
import { buildReceipt } from '../../utils/receipt-builder';

// Orders screen: today's orders on the left, the bill of the selected order on the right.
@Component({
  selector: 'app-orders-page',
  imports: [CurrencyPipe, DatePicker, VoidOrderDialog],
  templateUrl: './orders-page.html',
  host: { class: 'block h-full' },
})
export class OrdersPage {
  protected readonly authService = inject(AuthService);
  private readonly orderService = inject(OrderService);
  private readonly printService = inject(PrintService);
  private readonly settingsService = inject(SettingsService);

  // Today in IST. A day after this cannot be picked.
  protected readonly todayIsoDate = getIstIsoDate(new Date());

  // The day being shown, like "2026-12-28". Starts on today.
  protected readonly selectedDate = signal(this.todayIsoDate);

  // The orders of the selected day, newest first.
  protected readonly orders = signal<Order[]>([]);
  protected readonly isLoading = signal(true);
  protected readonly errorMessage = signal('');
  private readonly selectedOrderId = signal<string | null>(null);

  // The order shown on the right. Nothing is shown until one is tapped.
  protected readonly selectedOrder = computed(() => {
    return this.orders().find((order) => order.id === this.selectedOrderId()) ?? null;
  });

  // The bill text of the selected order, built the same way it will be printed.
  protected readonly receiptText = computed(() => {
    const order = this.selectedOrder();
    if (order === null) {
      return '';
    }
    return buildReceipt(order, this.settingsService.settings());
  });

  // Heading of the list: "Today's orders" or "Orders on 27-Dec-2026".
  protected readonly heading = computed(() => {
    if (this.selectedDate() === this.todayIsoDate) {
      return "Today's orders";
    }
    // Noon IST is used so the date can never slip to another day.
    const date = new Date(`${this.selectedDate()}T12:00:00+05:30`);
    return `Orders on ${formatIstDate(date)}`;
  });

  // Voided orders stay in the list but are not counted in the count and total at the top.
  private readonly countedOrders = computed(() => this.orders().filter((o) => !isVoided(o)));
  protected readonly countedOrderCount = computed(() => this.countedOrders().length);
  protected readonly voidedOrderCount = computed(
    () => this.orders().length - this.countedOrders().length,
  );

  // Sum of the selected day's orders, shown at the top of the list.
  protected readonly todaysTotal = computed(() => {
    return this.countedOrders().reduce((sum, order) => sum + order.total, 0);
  });

  // The bill panel. Wide screens: always on the right. Phones: shown over the list once an order is tapped.
  protected readonly billOpenClasses =
    'fixed inset-0 z-40 overflow-y-auto bg-surface p-4 lg:static lg:z-auto lg:min-h-0 lg:rounded-2xl lg:bg-panel lg:shadow-soft dark:bg-surface-dark lg:dark:bg-panel-dark';
  protected readonly billClosedClasses =
    'hidden lg:block lg:min-h-0 lg:overflow-y-auto lg:rounded-2xl lg:bg-panel lg:p-4 lg:shadow-soft lg:dark:bg-panel-dark';

  // True while the "Void order" popup is open.
  protected readonly isVoidOpen = signal(false);
  protected readonly voidErrorMessage = signal('');

  // Lets the template ask whether an order is voided.
  protected readonly isVoided = isVoided;

  constructor() {
    this.loadOrders();
  }

  // Reads the selected day's orders again (also used by the Refresh button).
  protected async loadOrders(): Promise<void> {
    this.isLoading.set(true);
    this.errorMessage.set('');

    try {
      const ordersOfDay = await this.orderService.getOrdersByDate(this.selectedDate());
      this.orders.set([...ordersOfDay].reverse());
    } catch {
      this.errorMessage.set('Could not load the orders. Please try again.');
    } finally {
      this.isLoading.set(false);
    }
  }

  // Called when another day is picked in the calendar.
  protected onDateChanged(isoDate: string): void {
    this.selectedDate.set(isoDate);
    this.selectedOrderId.set(null);
    this.loadOrders();
  }

  // Called when "Void order" is tapped on the bill: opens the popup.
  protected openVoidDialog(): void {
    this.voidErrorMessage.set('');
    this.isVoidOpen.set(true);
  }

  // Called when the popup is cancelled.
  protected closeVoidDialog(): void {
    this.isVoidOpen.set(false);
  }

  // Called when the void is confirmed in the popup: cancels the order and updates the list.
  protected async onVoidConfirmed(reason: string): Promise<void> {
    const order = this.selectedOrder();
    if (order === null) {
      return;
    }

    try {
      const voidedOrder = await this.orderService.voidOrder(
        order.id,
        reason,
        this.authService.user()?.email,
      );
      this.orders.update((orders) =>
        orders.map((o) => (o.id === voidedOrder.id ? voidedOrder : o)),
      );
    } catch (error) {
      const text = error instanceof Error ? error.message : 'Could not void the order.';
      this.voidErrorMessage.set(text);
    } finally {
      this.isVoidOpen.set(false);
    }
  }

  // The line under an order number in the list, e.g. "Takeaway · UPI".
  protected getOrderSummary(order: Order): string {
    return `${order.orderTypeName} · ${order.paymentModeName}`;
  }

  // Closes the open bill (phones use this to go back to the list).
  // Prints the bill of the selected order again (KOT and customer bill).
  protected printBill(): void {
    this.printService.print(this.receiptText());
  }

  protected closeBill(): void {
    this.selectedOrderId.set(null);
  }

  // Called when an order in the list is tapped.
  protected selectOrder(order: Order): void {
    this.selectedOrderId.set(order.id);
  }

  // Whether the order is the one currently open (used to highlight it).
  protected isSelected(order: Order): boolean {
    return order.id === this.selectedOrderId();
  }

  // The time an order was placed, e.g. "02:05 PM".
  protected getTime(order: Order): string {
    return formatIstTime(new Date(order.createdAt));
  }
}
