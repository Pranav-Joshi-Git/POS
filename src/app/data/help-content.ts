// The text of the Help pages. To change what Help says, edit this file only.
// When a feature or setting is added to the app, add or update its section here too.

// One topic in a help guide. Only the parts that are filled in are shown.
export interface HelpSection {
  id: string;
  title: string;
  intro?: string; // a short paragraph
  steps?: string[]; // numbered steps
  notes?: string[]; // bullet points, shown after the steps
  table?: { headings: string[]; rows: string[][] };
}

// The Help for the Counter login: only what a person at the counter sees and does.
export const COUNTER_GUIDE: HelpSection[] = [
  {
    id: 'counter-sign-in',
    title: 'Signing in and out',
    steps: [
      'Open the app and type your email and password, then tap Sign in.',
      'To sign out, tap Sign out at the top right (do this when you hand the tablet over).',
    ],
    notes: [
      'Forgot your password? Type your email on the sign-in screen and tap "Forgot password?". A link to choose a new one is emailed to you (check spam too).',
      'You only see Billing and Orders. Menu, Reports and Settings are for the owner.',
      'The same login can be open on more than one device. Signing in on another device does not sign you out of the first one.',
      'If the owner changes the menu, a price or a setting, your device may not show it straight away. Refresh the page, or close and reopen the app, to see the change.',
    ],
  },
  {
    id: 'counter-order',
    title: 'Taking an order (Billing)',
    steps: [
      'Pick a category on the left (or the chips at the top on a phone); the number next to it is how many items it has. Then tap an item to add one. Tap it again to add another, or use the − on the card to take one off.',
      'In the order panel use − and + to change a quantity (− on a single item removes it), or Clear to start again. On a phone, tap the "View order" bar at the bottom to open the order.',
      'Choose the order type, for example Dine-In or Takeaway. A type with an extra charge shows it, like +₹5, and it is added to the total.',
      'Tap the payment button, for example Cash or UPI. A "Confirm order" box shows the items and total. If the owner has switched on GST, it shows as extra lines above the total (CGST and SGST are the two halves of GST), and the total is rounded to the nearest rupee.',
      'Tap "Confirm & Print". The order is saved with the next order number and the receipt prints.',
    ],
    notes: [
      'Greyed-out items are sold out today and cannot be added. The owner switches them back on.',
      'Order numbers start again every day. Call out the number on the receipt.',
      'If you tap Cancel in the confirm box, nothing is saved and your order stays as it was.',
    ],
  },
  {
    id: 'counter-print',
    title: 'Printing and reprinting',
    intro:
      'The receipt has two parts on one strip: the kitchen slip (no prices) on top and the customer bill below. Tear along the TEAR HERE line to split them.',
    steps: [
      'The first time, Chrome asks to open RawBT. Tick "Always allow" if you see it, then tap Open or Allow. After that it prints without asking.',
      'To print an old bill again, open Orders, tap the order and tap "Print bill".',
    ],
    notes: [
      'Nothing printed? Check that the printer is on, has paper and is connected in the RawBT app. Then print the bill again from Orders. The order itself is already saved.',
      'Printing works through the RawBT app on an Android tablet or phone. RawBT must be installed and the printer paired inside it.',
    ],
  },
  {
    id: 'counter-orders',
    title: 'Looking at orders',
    steps: [
      "Open Orders. It shows today's orders, newest first.",
      'To see another day, tap the calendar icon and pick the date, then tap Refresh.',
      'Tap an order to see its bill. On a phone it opens full-screen; tap "Back to orders" to return.',
    ],
    notes: [
      'A VOID tag and a struck-through total mean the order was cancelled. It is not counted in sales.',
    ],
  },
  {
    id: 'counter-void',
    title: 'Cancelling (voiding) an order',
    intro:
      'You can cancel an order only if the owner has allowed it. If you do not see a "Void order" button on an order, ask the owner.',
    steps: [
      'Open Orders and tap the order.',
      'Tap "Void order", choose a reason (choose Other and type a short note if none fits) and confirm.',
    ],
    notes: [
      'A voided order is never deleted. It stays on record with the reason, so the books always add up.',
      'A void cannot be undone. If the order was voided by mistake, enter it again as a new order.',
    ],
  },
  {
    id: 'counter-messages',
    title: 'Messages you may see',
    table: {
      headings: ['Message', 'What it means and what to do'],
      rows: [
        [
          'Could not load the data (red strip with Retry)',
          'The menu or settings did not load. Check the internet and tap Retry.',
        ],
        [
          'No internet connection',
          'The order was not saved. Check the network and tap Confirm & Print again.',
        ],
        [
          'The free daily limit of the database is used up',
          'The app cannot read or save until about 1:30 PM IST. Tell the owner. Keep a written note of orders meanwhile.',
        ],
        [
          'About … free database reads used (yellow strip)',
          'Only a warning. The app keeps working. Tell the owner if it shows up early in the day.',
        ],
        [
          'You are not allowed to do this',
          'Your login does not have this permission. Ask the owner.',
        ],
      ],
    },
  },
  {
    id: 'counter-tablet',
    title: 'Setting up a new tablet',
    steps: [
      'Install RawBT from the Play Store and open it once.',
      "Pair the printer in the tablet's Bluetooth settings, then choose it in RawBT under Settings → Printer. Set the paper width to 58 mm.",
      'Open the app in Chrome and sign in. Place a test order and print it.',
    ],
    notes: [
      'In the tablet\'s battery settings, set RawBT (and Chrome) to "Unrestricted" so printing works after the tablet has been idle.',
      'The owner can use the Printer test page (Settings → Receipt) to check the paper width without making an order.',
    ],
  },
];

// The Help for the Admin (owner) login.
export const ADMIN_GUIDE: HelpSection[] = [
  {
    id: 'admin-overview',
    title: 'What each screen does',
    table: {
      headings: ['Screen', 'What it is for'],
      rows: [
        ['Billing', 'Take an order and print it. The Counter login uses this all day.'],
        ['Orders', 'Look at the orders of any day, print a bill again, or void an order.'],
        ['Menu', 'Items, prices, categories. Only the Admin login can change these.'],
        [
          'Reports',
          'Sales for a range of days, charts, top items, and a CSV download of the orders.',
        ],
        [
          'Settings',
          'Outlet details, order types, payment modes, void reasons, receipt and advanced values.',
        ],
        ['Help (?)', 'This page. The Counter login sees a shorter one.'],
      ],
    },
    notes: [
      'There are two kinds of login. Admin (you) can do everything. Counter can only bill and look at orders, and void only if you allow it in Settings → Orders.',
      'Your data is stored online, so the same menu, settings and orders show on every device you sign in on.',
    ],
  },
  {
    id: 'admin-add-item',
    title: 'Add a menu item',
    steps: [
      'Open Menu. In the Add item box, choose the Category (tap "Edit categories" if it does not exist yet).',
      'Type the item name and the price in rupees. A description is optional.',
      'Leave "Available today" ticked and tap Add item.',
    ],
    notes: ['The item shows on the Billing screen straight away, on every device.'],
  },
  {
    id: 'admin-edit-item',
    title: 'Change a price, rename an item, mark it sold out',
    steps: [
      'Open Menu and find the item in the list. Tap Edit.',
      'Change the name, category, price or description, then tap Save changes.',
      'To mark an item sold out for today, tap its Available / Sold out button in the list. Tap again to bring it back.',
    ],
    notes: [
      'A new price applies to new orders only. Old orders keep the name and price they were sold at, so past reports never change.',
    ],
  },
  {
    id: 'admin-delete-item',
    title: 'Delete a menu item',
    steps: ['Open Menu, find the item and tap Delete, then confirm.'],
    notes: [
      'Old orders keep the item. If you may want it back later, mark it sold out instead of deleting.',
    ],
  },
  {
    id: 'admin-categories',
    title: 'Categories',
    steps: [
      'Open Menu and tap "Edit categories" next to the Category field.',
      'Add a new category, rename one, delete one, or use the ↑ and ↓ arrows to change the order. That order is the order on the Billing screen.',
    ],
    notes: [
      'Renaming a category moves its items to the new name.',
      'Each category gets a colour from its place in the list, shown on the Billing screen. Moving a category up or down changes its colour.',
      'Deleting a category does not delete its items. They stay on the menu without a category, and show under "All" on the Billing screen.',
      'Reports groups sales by the category an item had when it was sold.',
    ],
  },
  {
    id: 'admin-order-types',
    title: 'Order types and payment modes',
    intro:
      'Settings → Orders has the lists of order types (like Dine-In, Takeaway) and payment modes (like Cash, UPI). The Billing screen builds its buttons from these lists.',
    steps: [
      'To add one, tap "+ Add order type" or "+ Add payment mode", type the name (and the extra charge for an order type), then tap Save settings.',
      'To hide one without deleting it, untick Active. Switched-off ones disappear from the Billing screen but stay in old orders.',
      'Use ↑ ↓ to change the order the buttons appear in.',
      'Tap ✕ to delete one. You are asked to confirm, and it is removed when you tap Save settings.',
    ],
    notes: [
      "An order type's charge is a flat amount added once to every order of that type, for example ₹5 for takeaway.",
      'Deleting is safe for old orders: they keep the name and charge they had. In Reports, sales of a deleted option are grouped under "Other".',
      'At least one order type and one payment mode must stay active.',
    ],
  },
  {
    id: 'admin-tax',
    title: 'GST',
    intro:
      'Settings → Orders has a GST section. It is switched off until you switch it on, so nothing changes on the bill until you do.',
    steps: [
      'GST: switch on "Add GST to bills" and enter the GST rate. The bill shows the GST split into CGST and SGST, half each (5% GST prints as 2.5% + 2.5%).',
      'Switch on "Menu prices include GST" if the price on your menu is what the customer pays. The bill then shows the items without GST, then the GST, and the item total does not change. Leave it off to add the GST on top of the menu price. The takeaway charge is never taxed: it is added after the GST.',
      'Enter your GSTIN on the Outlet tab so it prints on the bill, then tap Save settings.',
    ],
    notes: [
      'Turn GST on only if the outlet is allowed to collect it from customers. If you are not sure, ask your accountant.',
      'The total is rounded to the nearest rupee. The difference shows as a "Round off" line on the bill, for example -₹0.25.',
      'Changes affect new orders only. Every order keeps the rates and the choices it was saved with, so old bills and reports never change.',
      'Reports show the CGST and SGST collected. They are already part of Sales, which is what customers paid. The CSV has columns for them too.',
      'The sample bill on the Receipt tab shows how it will look before you save.',
    ],
  },
  {
    id: 'admin-void',
    title: 'Void reasons, and who may void',
    steps: [
      'Settings → Orders → Void reasons: add, reorder or remove the reasons offered when an order is voided. "Other" (with a note) is always offered last.',
      'Tick "Counter logins can void orders" if you want the Counter login to void too. Leave it off to keep voiding with you only.',
      'Tap Save settings.',
    ],
    notes: [
      'Orders can never be edited or deleted, only voided. A voided order stays on record with its reason and time, and is left out of sales.',
      'A void cannot be undone. If it was a mistake, enter the order again.',
    ],
  },
  {
    id: 'admin-orders',
    title: 'Look at, print and void orders',
    steps: [
      'Open Orders, pick a date and tap Refresh if needed. Tap an order to see its bill.',
      'Tap "Print bill" to print it again, or "Void order" to cancel it (choose a reason and confirm).',
    ],
  },
  {
    id: 'admin-receipt',
    title: 'Outlet details, receipt and printing',
    steps: [
      'Settings → Outlet: name, tagline, address, phone, GSTIN and FSSAI number. They print at the top of the bill; GSTIN and FSSAI print only when filled in.',
      'Settings → Receipt: the footer text, whether a receipt prints as soon as an order is saved, and whether the item descriptions print on the bill. A live preview shows exactly what will print.',
      'Tap Save settings after any change.',
    ],
    notes: [
      'Printing goes through the RawBT app on Android. The Printer test page (Settings → Receipt) prints a ruler and a sample receipt so you can check the width and the tear gap.',
      'Receipt amounts print as "Rs." because many thermal printers cannot print the ₹ sign.',
      'The kitchen slip always prints the item description under the item (for example what is in a combo), so the kitchen knows what to make.',
      'Switch off "Print the receipt as soon as an order is saved" when you are testing on a computer; otherwise every order opens the browser\'s print window.',
    ],
  },
  {
    id: 'admin-history',
    title: 'Who changed what (History)',
    steps: [
      'Open Settings and tap the History tab.',
      'Each line shows what was changed (Settings, Menu or Categories), who did it, the time in India time, and the old and the new value.',
      'Tap Refresh to see the latest changes.',
    ],
    notes: [
      'It records Settings saves, menu item changes (including Sold out), category changes and imports. It shows the latest 100.',
      'History cannot be edited or deleted. It starts from the day this feature was added; earlier changes were not recorded.',
      'The name shown is the login email, so give each person their own login.',
    ],
  },
  {
    id: 'admin-reports',
    title: 'Reports and downloading orders',
    steps: [
      'Open Reports and pick Today, Yesterday, Last 7 days or This month, or choose From and To dates.',
      'The numbers cover Sales, Orders, Average order and Voided orders, with charts by day, payment mode, order type and category, a Top items list (beside the category chart) and Voided orders by reason. When GST was collected, a "GST" card shows the amounts.',
      'Tap "Download orders (CSV)" to save the orders of the shown days. It opens in Excel or Google Sheets.',
    ],
    notes: [
      'Voided orders are left out of sales but are in the CSV, marked Voided. The CSV also has who billed each order and who voided it (their login email).',
      'The longest range is set in Settings → Advanced. Long ranges use more of the free database limit.',
      'There are no automatic backups on the free plan, so download the CSV regularly (for example at the end of every month) and keep the files safe. Menu → Export saves the menu as a file in the same way.',
    ],
  },
  {
    id: 'admin-advanced',
    title: 'Advanced settings',
    intro:
      'Settings → Advanced has numbers that used to be fixed in the app. Each one explains what changing it does. "Restore starting values" puts them all back.',
    table: {
      headings: ['Setting', 'Starting value', 'What it controls'],
      rows: [
        [
          'First order number of each day',
          '101',
          'The number the first order of a day gets. Applies from the next day.',
        ],
        ['Receipt width', '32', 'Characters per printed line. 32 for a 58mm printer, 48 for 80mm.'],
        [
          'Blank lines above TEAR HERE',
          '5',
          'Gap between the kitchen slip and the bill. More lines use more paper.',
        ],
        ['Blank lines after the bill', '4', "Keeps the footer clear of the printer's tear bar."],
        [
          'Longest report range',
          '31 days',
          'How many days Reports may load at once. More days use more free reads.',
        ],
        ['Read warning level', '50%', 'When the yellow warning strip appears.'],
      ],
    },
  },
  {
    id: 'admin-users',
    title: 'Add a new login, reset a password, switch a login off',
    intro:
      'Logins are managed in the Firebase console (console.firebase.google.com, project crunchx-pos), because the free plan has no way to do it inside the app. Sign in there with the Google account that owns the project.',
    steps: [
      'Build → Authentication → Users → Add user. Type the email and a password and save. Copy the User UID that appears.',
      'Build → Firestore Database → Data. Open the users collection and tap Add document.',
      'Paste the User UID as the Document ID. Add two string fields: role = counter (or admin) and outletId = main. Save.',
      'Tell the person to sign in with that email and password.',
    ],
    notes: [
      'Without that users document a login cannot get in: the app signs it out and says "This login has no role set up".',
      'Type role and outletId exactly like that (capital I in outletId), in lower case values.',
      'Reset a password: the person taps "Forgot password?" on the sign-in screen. Or in Authentication → Users, use the ⋮ menu next to the login.',
      'Switch a login off: Authentication → Users → ⋮ → Disable account. Delete the account there too when someone leaves, and delete their users document.',
      'Use real inboxes for logins, because reset emails go to that address.',
    ],
  },
  {
    id: 'admin-warnings',
    title: 'Warnings and the daily limit',
    intro:
      'The app runs on the free Firebase plan, which allows 50,000 database reads and 20,000 writes a day. At about 200 orders a day you should stay far below that.',
    table: {
      headings: ['What you see', 'What to do'],
      rows: [
        [
          'Yellow strip: about … of 50000 free reads used',
          'A warning only, counted on that device. Avoid long report ranges and repeated refreshing. You can change the warning level in Settings → Advanced.',
        ],
        [
          'Red strip: Could not load the data',
          'Check the internet, then tap Retry. If it says the daily limit is used up, wait until about 1:30 PM IST, when the day restarts.',
        ],
        [
          'Order not saved: daily limit used up',
          'Note orders on paper until the limit restarts. Nothing already saved is lost.',
        ],
      ],
    },
  },
  {
    id: 'admin-editable',
    title: 'What can I change myself?',
    intro:
      'Nothing about your menu or options needs a developer. This is where each thing is changed.',
    table: {
      headings: ['Where', 'What you can change'],
      rows: [
        [
          'In the app (Admin login)',
          'Menu items, prices, categories and sold-out status (Menu). Outlet name, address, phone, GSTIN, FSSAI, receipt footer, automatic printing, order types and charges, payment modes, GST (rate, and whether prices include it), void reasons, whether the Counter can void, and the six Advanced values (Settings).',
        ],
        [
          'In the Firebase console',
          'Logins, passwords and roles: who can sign in, whether they are Admin or Counter, and which outlet they belong to.',
        ],
        [
          'Needs a developer (changed in the code)',
          'The look of the app (colours, logo), the timezone (always India time), the built-in "Other" void reason, the structure of the receipt, the security rules, and new features.',
        ],
      ],
    },
  },
  {
    id: 'admin-devices',
    title: 'Several devices and logins',
    intro:
      'You can be signed in on more than one device at the same time, for example the counter tablet and your phone. This is what to expect.',
    notes: [
      'Signing in on a second device does not sign out the first one. Each device stays signed in until someone taps Sign out on that device.',
      'Orders from different devices never clash. Each order gets the next number, even if two devices save at the same moment.',
      'Changes do not show up on other devices by themselves. If you change the menu, a price, sold-out items or Settings on one device, refresh the page (or close and reopen the app) on the others. On the Orders screen, tap Refresh to see new orders.',
      'A changed role (Admin or Counter) shows on a device after it is refreshed or signed in again.',
      'If you change a password, devices that are already signed in may stay signed in for up to about an hour. The new password is needed the next time someone signs in.',
      'The app does not record who took or voided an order. If two people share one login, you cannot tell them apart, so give each person their own login.',
      'To stop someone using the app, use the Firebase console: delete their record in the "users" collection (they lose access to the data at once) and disable their login in Authentication → Users. There is no "sign out everywhere" button.',
    ],
  },
  {
    id: 'admin-updates',
    title: 'Updates and getting help',
    notes: [
      'The app updates itself. When a new version is published, refresh the page (or close and reopen the app) to get it.',
      'If something looks old after an update, hard-refresh: Ctrl+Shift+R on a computer, or clear the site data in Chrome on the tablet.',
      'Developer notes (setup, deploying, security rules) are in the README of the project.',
    ],
  },
];
