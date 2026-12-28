import { Order } from '../models/order.model';
import { Settings } from '../models/settings.model';

// A made-up order, used only to show a receipt preview on the Settings screen.
// It uses the first order type that has a charge (so the charge line shows), and the first payment mode.
export function createSampleOrder(settings: Settings): Order {
  const activeOrderTypes = settings.orderTypes.filter((orderType) => orderType.isActive);
  const orderType = activeOrderTypes.find((type) => type.charge > 0) ?? activeOrderTypes[0] ?? null;
  const paymentMode = settings.paymentModes.find((mode) => mode.isActive) ?? null;

  const subtotal = 2 * 65 + 35;
  const extraCharge = orderType ? orderType.charge : 0;

  return {
    id: 'sample-101',
    orderNumber: 101,
    isoDate: '2026-12-28',
    createdAt: new Date().toISOString(),
    orderType: orderType ? orderType.id : 'sample',
    orderTypeName: orderType ? orderType.name : 'Dine-In',
    paymentMode: paymentMode ? paymentMode.id : 'sample',
    paymentModeName: paymentMode ? paymentMode.name : 'Cash',
    lines: [
      { name: 'Classic CrunchX', quantity: 2, unitPrice: 65 },
      { name: 'Special Masala Chaas', quantity: 1, unitPrice: 35 },
    ],
    subtotal,
    extraCharge,
    total: subtotal + extraCharge,
  };
}
