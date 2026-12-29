import { Order } from '../models/order.model';
import { Settings } from '../models/settings.model';
import { calculateAmounts } from './order-amounts';

// A made-up order, used only to show a receipt preview on the Settings screen.
// It uses the first order type that has a charge (so the charge line shows).
// It always uses the first payment mode.
export function createSampleOrder(settings: Settings): Order {
  const activeOrderTypes = settings.orderTypes.filter((orderType) => orderType.isActive);
  const orderTypeWithCharge = activeOrderTypes.find((type) => type.charge > 0);
  const orderType = orderTypeWithCharge ?? activeOrderTypes[0] ?? null;
  const paymentMode = settings.paymentModes.find((mode) => mode.isActive) ?? null;

  const lines = [
    {
      name: 'Classic Combo 1 (Peri)',
      quantity: 1,
      unitPrice: 159,
      description: 'Classic CrunchX + Special Masala Chaas + Peri Peri Fries',
    },
    {
      name: 'Spcl Combo 2: PeriPeri (Peri)',
      quantity: 1,
      unitPrice: 189,
      description: 'Peri Peri CrunchX + Classic Cold Coffee + Peri Peri Fries',
    },
    { name: 'Special Masala Chaas', quantity: 1, unitPrice: 35 },
  ];
  let subtotal = 0;
  for (const line of lines) {
    subtotal += line.quantity * line.unitPrice;
  }
  const extraCharge = orderType ? orderType.charge : 0;
  const amounts = calculateAmounts(subtotal, extraCharge, settings);

  return {
    id: 'sample-101',
    orderNumber: 101,
    isoDate: '2026-12-28',
    createdAt: new Date().toISOString(),
    orderType: orderType ? orderType.id : 'sample',
    orderTypeName: orderType ? orderType.name : 'Dine-In',
    paymentMode: paymentMode ? paymentMode.id : 'sample',
    paymentModeName: paymentMode ? paymentMode.name : 'Cash',
    lines,
    subtotal,
    extraCharge,
    gst: amounts.gst ?? undefined,
    roundOff: amounts.roundOff !== 0 ? amounts.roundOff : undefined,
    total: amounts.total,
  };
}
