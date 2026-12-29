// A way a customer can pay, e.g. Cash or UPI. Set up on the Settings screen.
export interface PaymentModeOption {
  id: string; // never changes, so old orders stay linked to it even if the name is edited
  name: string;
  isActive: boolean; // switched-off modes are not shown at the counter but stay in old orders
}

// A kind of order, e.g. Dine-In or Takeaway, with an optional extra charge. Set up on the Settings screen.
export interface OrderTypeOption {
  id: string; // never changes, so old orders stay linked to it even if the name is edited
  name: string;
  charge: number; // flat charge in rupees added once to every order of this type (0 for none)
  isActive: boolean; // switched-off types are not shown at the counter but stay in old orders
}

// Outlet settings the owner can change on the Settings screen.
export interface Settings {
  voidReasons: string[]; // the reasons offered when an order is voided ("Other" is always added last)
  counterCanVoid: boolean; // true = Counter logins may void orders too (Admin always can)
  paymentModes: PaymentModeOption[];
  orderTypes: OrderTypeOption[];

  // Printed at the top of the customer bill
  outletName: string;
  tagline: string; // e.g. "By Ram Bhandaar"
  address: string;
  phone: string;

  // Registration numbers, printed on the bill when filled in
  fssaiNumber: string;
  gstin: string;

  // GST on bills. Off by default; only switch it on if the outlet may collect GST from customers.
  gstEnabled: boolean; // true = the bill shows GST, split into CGST and SGST
  gstPercent: number; // the full rate, e.g. 5 (CGST and SGST are half each, 2.5 + 2.5)
  pricesIncludeGst: boolean; // true = menu prices already contain GST; false = GST is added on top

  // Printed at the bottom of the customer bill
  receiptFooter: string;
  printItemDescriptions: boolean; // true = the item descriptions (what is in a combo) also print on the customer bill; the kitchen slip always has them
  printAfterOrder: boolean; // true = the receipt is sent to the printer as soon as an order is saved

  // Advanced: values that used to be fixed in the code. Each has an impact note on the Settings screen.
  firstOrderNumber: number; // the order number the first order of every day gets
  receiptWidth: number; // characters per printed line (32 for a 58mm printer)
  tearGapLines: number; // blank lines above the "TEAR HERE" line between the kitchen slip and the bill
  endBlankLines: number; // blank lines after the bill, so the text clears the printer's tear bar
  maxReportDays: number; // the longest range Reports will load
  readWarningPercent: number; // warn when this share (in %) of the free daily database reads is used
}
