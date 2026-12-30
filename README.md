# CrunchX POS

A point-of-sale web app for **CrunchX by Ram Bhandaar**, a single food outlet doing roughly 100-200 orders a day.
It replaced a paid Zoho POS (about ₹700 a month) and runs on free tiers only: Firebase Spark plan, no backend of our own.

Live: <https://crunchx-pos.web.app> (project `crunchx-pos`) · Dev/test: <https://crunchx-pos-dev.web.app> (project `crunchx-pos-dev`)

This file is written as a hand-over (KT) document. If you have just cloned the repo, read it top to bottom once and you should be able to run, change, test and deploy everything.

| | |
|---|---|
| **App** | Angular 22 (standalone components, signals, reactive forms), TypeScript 6, Tailwind CSS 4 |
| **Data** | Cloud Firestore (Standard edition, region `asia-south1`, production mode) |
| **Login** | Firebase Authentication (email + password) |
| **Hosting** | Firebase Hosting (site `crunchx-pos`) |
| **Printing** | Helett pocketPOS Lite 58mm (203 DPI, Bluetooth + USB-C) through the RawBT Android app |
| **Tests** | 179 unit tests (Vitest via `ng test`) + 33 security-rule tests (Firestore emulator) |
| **Devices** | One counter Android tablet (Chrome), plus phones and a laptop for the owner. Fully responsive |

## Contents

1. [Quick start: run, test, build, deploy](#1-quick-start-run-test-build-deploy)
2. [The story: how one order travels](#2-the-story-how-one-order-travels)
3. [How the code is organised](#3-how-the-code-is-organised)
4. [Data model (Firestore)](#4-data-model-firestore)
5. [Roles and security rules](#5-roles-and-security-rules)
6. [What is configurable and where](#6-what-is-configurable-and-where)
7. [Printing](#7-printing)
8. [Firebase setup from scratch](#8-firebase-setup-from-scratch)
9. [Day-to-day operations](#9-day-to-day-operations)
10. [Free-plan limits and cost model](#10-free-plan-limits-and-cost-model)
11. [Design decisions and why](#11-design-decisions-and-why)
12. [Gotchas and troubleshooting](#12-gotchas-and-troubleshooting)
13. [Known limits and roadmap](#13-known-limits-and-roadmap)
14. [Where do I change X?](#14-where-do-i-change-x)
15. [House rules for contributing](#15-house-rules-for-contributing)

---

## 1. Quick start: run, test, build, deploy

**You need:**
- Node.js and npm (developed on Node v26).
- To deploy: the Firebase CLI (`npm install -g firebase-tools`) and `firebase login` with the owner's Google account.
- For rule tests only: Java (see the note at the end of this section).

### Run it

```bash
npm install
npm start        # opens http://localhost:4200 and uses the DEV Firebase project
```

Sign in with a **dev** login. If the dev project has none yet, create one first (see "Dev logins" below).

### Two environments: dev and live

There are two separate Firebase projects. Each has its own logins, menu, settings and orders, so nothing you do in dev can reach live.

| | **Dev** (`crunchx-pos-dev`) | **Live** (`crunchx-pos`) |
|---|---|---|
| Used by | `npm start`, `npm run watch`, `npm run build:staging` | `npm run build` |
| Site | https://crunchx-pos-dev.web.app (tablet and phone tests) | https://crunchx-pos.web.app |
| Data | Test data. Free to create and delete. | Real orders |
| CLI flag | `--project dev` | `--project live` |
| Screen | Amber "DEV ENVIRONMENT" strip at the top | No strip |

**Typical flow:** change code → run with `npm start` → deploy to dev and test on the tablet and phone → deploy to live.

How it works: the live Firebase settings are in `src/app/data/firebase-config.ts` and the dev ones in `firebase-config.dev.ts`. `angular.json` swaps the dev file in for the `development` and `staging` builds (`fileReplacements`), so the app code never knows which project it uses. These web settings are public by design; the security rules protect the data. The amber strip appears whenever the project id ends in `-dev` (`utils/test-project.ts`).

### Everyday commands

| Command | What it does |
|---|---|
| `npm start` | Local dev server, dev data |
| `npm test -- --watch=false` | Unit tests, one run (179 tests) |
| `npm run test:rules` | Firestore security-rule tests (33 checks, needs Java) |
| `npx prettier --write "src/**/*.{ts,html,css}"` | Format the code (run from the project root) |
| `npm run build` | Production build with **live** settings |
| `npm run build:staging` | Production build with **dev** settings |

### Deploy

Always name the project with `--project dev` or `--project live`, and read the project name in the output (`hosting[crunchx-pos-dev]`) before you trust it.

**To dev** (for tablet and phone tests):

```bash
npm run build:staging
firebase deploy --only hosting --project dev
firebase deploy --only firestore:rules --project dev      # only if the rules changed
```

**To live:**

```bash
npm run build
grep -rl "crunchx-pos-dev" dist/crunchx-pos/browser       # must print nothing
firebase deploy --only hosting --project live
firebase deploy --only firestore:rules --project live     # only if the rules changed
```

`dist` holds whichever build ran last. After a `build:staging`, run `npm run build` again before a live deploy; the `grep` above catches a mix-up.

Roll back: Firebase console → Hosting → release history → roll back.

### Dev logins

The dev project needs its own login and its own `users/{uid}` record. Do not reuse live UIDs or the live password.
1. Firebase console → project `crunchx-pos-dev` → Authentication → Users → Add user. Copy the **User UID**.
2. Firestore → collection `users` → document ID = that UID, fields `role` = `admin` (or `counter`) and `outletId` = `main`.
3. Sign in, then Menu → "Load default menu" to fill the dev menu.

On a new PC: `npm install`, `firebase login`, `npm start`. Everything else already lives in the cloud.

> **Easy mistake:** dev and live look almost identical. Check the address bar and the amber strip (`localhost` and `crunchx-pos-dev.web.app` are dev) before you create or delete anything.

### Notes

- **Unit tests** (`*.spec.ts` next to the code) cover the pure logic: receipt builder, report builder, totals, date ranges, CSV, migration of old orders, settings merge, share slices, services and storages (with Local fakes), the help page.
- **Rule tests** need Java for the Firestore emulator. The script runs `firebase-tools@13` through `npx` because newer Firebase CLI versions need Java 25 and the development machine has Java 11. With Java 25 or newer you can use plain `firebase emulators:exec`.
- `firebase.json` sends every URL to `index.html` (single-page app), sets `Cache-Control: no-cache` on pages and long caching on the hashed `.js`/`.css` files, so a refresh always picks up a new version.

## 2. The story: how one order travels

Follow one order from the counter to the monthly report. Almost every file in the project is touched on the way.

1. **Sign in.** A cashier opens the site and signs in with email and password (`login-page`). `FirebaseAuthStorage` signs in with Firebase Auth, then reads the person's record `users/{uid}` from Firestore to learn their **role** (`admin` or `counter`) and **outlet** (`outletId`). A login with no valid record is signed out straight away. `AuthService` keeps the result in a signal and tells `OutletSession` which outlet to use.
2. **Guards.** Every screen sits behind `authGuard`. Routes list the roles allowed (`data: { roles: [...] }`); a Counter who types `/reports` is sent back to Billing. The top bar and phone bottom bar only show the links a role may open (`navigation.ts`).
3. **Load.** `SettingsService` and `MenuService` load the outlet's settings and menu once (they wait on `OutletSession` until someone is signed in) and keep them in signals. If a load fails, `StatusBanner` shows a red strip with Retry.
4. **Billing.** The cashier taps items (`item-grid`) into the cart (`CartService`), picks an order type (Dine-In, Takeaway...) and taps a payment button (Cash, UPI...). Both lists are built from Settings, never from code.
5. **Confirm.** `order-confirm-dialog` shows the total. "Confirm & Print" calls `OrderService.placeOrder`, which copies the item names, prices, order type name, payment mode name and extra charge **into the order**, so later menu or settings edits never change history.
6. **Save.** `FirestoreOrderStorage.placeOrder` runs **one Firestore transaction**: read today's counter `counters/{YYYY-MM-DD}`, take the next number (101, 102...), write the counter and the order together. Two devices ordering at the same instant can never get the same number. The security rules double-check the numbering (section 5).
7. **Print.** Unless switched off in Settings, `PrintService` sends the 32-character receipt text to the RawBT app on the tablet, which prints it on the Bluetooth printer. One strip: kitchen slip (no prices), a "TEAR HERE" gap, then the customer bill. The printer has no cutter.
8. **Orders.** The Orders screen lists a day's orders. An order can be printed again or **voided** (reason required; "Other" needs a note). A void sets `voidedAt`, `voidReason` and `voidedBy` (the email of who did it). Nothing else on an order can ever change, and orders can never be deleted.
9. **Reports.** The Reports screen reads the orders of a date range (`getOrdersBetween`), `buildReport` turns them into totals, charts and top items, and the owner can download the same orders as a CSV. Voided orders are excluded from sales but stay in the CSV, marked Voided.
10. **Guard rails.** `ReadCounterService` counts database reads on the device and `StatusBanner` warns at a chosen share of the free daily quota. Database errors are turned into readable messages (`database-error.ts`).

## 3. How the code is organised

```
src/app/
  app.config.ts        Wires the abstract storage classes to the Firestore ones (one line each)
  app.routes.ts        URLs -> pages, with the role guard
  auth.guard.ts        Signed in? Right role?
  navigation.ts        The nav links and which roles see them
  pages/               One folder per screen: billing, orders, menu, reports, settings,
                       help, login, print-test
  components/          Reusable pieces: app-shell, cart-panel, item-grid, category-list,
                       date-picker, select-dropdown, sales-chart, share-chart, dialogs,
                       status-banner, theme-toggle, logo ...
  services/            State and storage (see below)
  models/              Plain TypeScript types: MenuItem, Order, Settings, AppUser, Report...
  data/                Starting values: default menu, default settings, Firebase config,
                       Firebase limits, the Help page text
  utils/               Pure functions with unit tests: receipt-builder, report-builder,
                       date-range, ist-date, order-totals, orders-csv, share-slices ...
firestore.rules        Security rules
rules-tests/           Security-rule tests (run against the Firestore emulator)
firebase.json          Hosting + Firestore rules config
```

**Layers.** Screens talk to **services**; services talk to an **abstract storage class**; the storage class is bound to Firestore in `app.config.ts`.

```
page / component  ->  Service (signals, rules of the app)  ->  Storage (abstract)  ->  Firestore
                      MenuService, SettingsService,           MenuStorage,             FirestoreMenuStorage,
                      OrderService, AuthService               SettingsStorage,         FirestoreSettingsStorage,
                                                              OrderStorage,            FirestoreOrderStorage,
                                                              AuthStorage              FirebaseAuthStorage
```

The app was first built on `localStorage` (`Local...Storage` classes) and moved to Firebase by changing the bindings only. The Local classes are kept because the unit tests use them as fast fakes; they are not bundled into the app.

Other services: `CartService` (the order being built), `ConfirmService` (our own "are you sure?" popup), `OutletSession` (which outlet), `PrintService`, `ReadCounterService`, `ThemeService` (light/dark).

**Conventions that matter when reading the code**
- State is held in **signals**; forms are typed reactive forms.
- Money is rupees as plain numbers: item prices and totals are whole rupees. Only CGST, SGST and round off can have paise (for example 1.75). They are worked out in whole **paise** inside `utils/order-amounts.ts`, so there are no floating-point errors, and the order total is always rounded to a whole rupee. Days are `YYYY-MM-DD` text in **IST** (`utils/ist-date.ts`), whatever timezone the device is in.
- Natives like the browser date picker and dropdown list were replaced with our own components on purpose (the owner found the native ones dated and inconsistent).
- Dark mode uses Tailwind's `dark:` variant with a `dark` class on the root; brand colours, surfaces, the soft card shadow and chart colours are tokens in `src/styles.css`. Each menu category gets a colour from its position in the category list (`utils/category-tones.ts`, 8 tones): a bar on the item cards and the selected chip on Billing. Reordering categories therefore changes their colours. The font is Plus Jakarta Sans.

## 4. Data model (Firestore)

```
users/{uid}                              { role: 'admin' | 'counter', outletId: 'main' }
outlets/{outletId}/
    menu/{itemId}                        { id, category, name, description, price, available }
    settings/general                     the Settings object (below)
    settings/categories                  { names: ['CrunchX', 'Fries', ...] }   order = order shown
    counters/{YYYY-MM-DD}                { lastNumber: 107 }
    orders/{YYYYMMDD-NNN}                the Order object (below)
    changeLog/{entryId}                  one entry per Settings / menu / category change (below)
```

`users/{uid}` is created by hand in the console (section 9). `outletId` is `main` for the one outlet today; a second outlet is just another id.

**Order** (`models/order.model.ts`) - a self-contained snapshot, also the invoice:
`id` (`20261228-101`), `orderNumber`, `isoDate` (IST day), `createdAt` (ISO time), `orderType` + `orderTypeName`, `paymentMode` + `paymentModeName`, `lines[] { name, quantity, unitPrice, category, description? }`, `subtotal`, `extraCharge`, optional `gst { percent, pricesIncludeGst, taxableAmount, cgst, sgst }`, optional `roundOff`, `total` (whole rupees, includes GST), optional `billedBy` (email of the login that made the order), and after a void `voidedAt` + `voidReason` + `voidedBy`. A line's `description` is copied from the menu item (the KOT always prints it, the bill only when Settings → Receipt allows it). The GST object is copied from the Settings of that moment and left out when GST was off, so old orders and reports never change when Settings change.
**Change log entry** (`models/change-log.model.ts`) - who changed Settings, the menu or the categories:
`id`, `changedAt` (ISO time in UTC), `changedAtIst` (the same moment in India time, e.g. `2026-12-30T11:54:30+05:30`), `isoDate` (IST day), `changedBy` (login email), `area` (`settings`, `menu` or `categories`), `summary` (one line) and `changes[] { field, from, to }` (values as plain text). `SettingsService` and `MenuService` write an entry after every successful change through `ChangeLogService`; nothing is written when nothing really changed. Settings are compared field by field (order types and payment modes by id, so a rename shows as a rename); a menu item edit lists only the fields that changed. One entry per action, so renaming a category with 20 items is one entry, not 20. The entry is a separate write after the change itself, so if only the log write fails the screen says "the change was saved, but writing it to the change log failed". It costs one extra write per change. Admin reads it in **Settings → History** (newest 100).

Names and prices are **copied** into the order. That is why options and menu items can be edited or deleted freely without rewriting history.

**Settings** (`models/settings.model.ts`): `outletName`, `tagline`, `address`, `phone`, `gstin`, `fssaiNumber`, `gstEnabled`, `gstPercent`, `pricesIncludeGst`, `receiptFooter`, `printAfterOrder`, `counterCanVoid`, `voidReasons[]`, `paymentModes[] { id, name, isActive }`, `orderTypes[] { id, name, charge, isActive }`, and the Advanced numbers `firstOrderNumber`, `receiptWidth`, `tearGapLines`, `endBlankLines`, `maxReportDays`, `readWarningPercent`.
Defaults live in `data/default-settings.ts`. `mergeSettings` fills anything missing in a saved document with its default, so adding a new setting never breaks an existing outlet.

## 5. Roles and security rules

Roles: **admin** (the outlet owner: everything for their outlet) and **counter** (billing and orders only). A third role, *master* (all outlets), is designed but not built.

All the real protection is in **`firestore.rules`**; hiding buttons in the UI is only convenience. The rules:

| Data | Read | Write |
|---|---|---|
| `users/{uid}` | only that person | nobody (set by hand in the console, so nobody can promote themselves) |
| `menu`, `settings` | anyone at that outlet | admin of that outlet |
| `counters/{day}` | anyone at that outlet | create only with the first order number; update only to `lastNumber + 1`; no delete |
| `orders/{id}` | anyone at that outlet | **create** only (see below); **update** only to void; no delete |
| `changeLog/{id}` | admin of that outlet | admin of that outlet, **create** only, and `changedBy` must be the signed-in email; no update, no delete |

- A person only ever reaches the outlet named in their own `users` record.
- **Creating an order** must come with a counter update in the same commit: the rules use `getAfter()` to check `order.orderNumber == counter.lastNumber`. The order must not arrive already voided and must have items.
- **Voiding** may change exactly `voidedAt`, `voidReason` and `voidedBy`, once. `voidedBy` (and `billedBy` on create), when present, must equal the signed-in email. Admin may always; a counter login may only when Settings has `counterCanVoid = true` (the rules read that setting).
- The first number of a day must equal the `firstOrderNumber` setting (101 if settings were never saved).

The rules are covered by `rules-tests/rules.test.mjs` (33 checks: signed-out access, cross-outlet access, role limits, numbering, immutability, void permission, change log). **Run them after every change to `firestore.rules`.**

## 6. What is configurable and where

The owner should never need a developer for day-to-day changes. There are three places things live.

**In the app (Admin login)**
- Menu: items, prices, categories, sold-out status, import/export as `.json`.
- Settings → Outlet: name, tagline, address, phone, GSTIN, FSSAI.
- Settings → Orders: order types and their extra charge, payment modes, GST (on/off, rate, "prices include GST"), void reasons, whether the Counter may void. The order types, payment modes and void reasons are lists: add, rename, switch off, reorder, delete.

**How GST is worked out** (`utils/order-amounts.ts`, covered by `order-amounts.spec.ts`; off by default):
- **GST, prices exclude GST:** GST = rate × items, added on top. The order type charge (like the takeaway charge) is never taxed: it is added after the GST.
- **GST, prices include GST:** the GST is taken out of the item prices (taxable = price × 100 / (100 + rate)), so the items total does not change. The order type charge is added after it, untaxed.
- **CGST and SGST** are half of the GST each (if the paise do not split evenly, SGST gets the extra paisa).
- The total is rounded to the nearest rupee and the difference is stored as `roundOff` and printed as a "Round off" line.
- `calculateTotals` (cart) and `OrderService.placeOrder` both use it, so the cart, the confirm popup, the saved order and the receipt always agree. The bill lines on screen come from `components/bill-breakdown`; the printed ones from `utils/receipt-builder.ts`.
- Reports add up the CGST and SGST of the sold orders. The CSV has columns for them.
- Settings → Receipt: footer text, print automatically after an order, live receipt preview, link to the printer test page.
- Settings → Advanced (each field explains its impact on screen): first order number of the day, receipt width, blank lines above the tear line and after the bill, longest report range, read-warning level.

**In the Firebase console:** logins, passwords, roles, outlets.

**In the code (developer):** brand colours and logo, IST as the timezone, the built-in "Other" void reason (`data/void-reasons.ts`), the layout of the receipt (`utils/receipt-builder.ts`), the Firebase free-plan numbers (`data/firebase-limits.ts`), security rules, and new features.

Rule of thumb in this project: **nothing the owner might want to change is hard-coded.** If you add something like that, put it in Settings (or the menu data) and read it from there.

## 7. Printing

- **How it prints.** `PrintService.print(text)`: on Android it opens a `rawbt:base64,...` link, which hands the text to the **RawBT** app; on other devices it opens the browser's print window on a 58mm page. RawBT must be installed and the printer paired inside RawBT.
- **First use on a tablet:** Chrome asks once to open RawBT ("Always allow"). After that it prints silently. Set RawBT and Chrome to "Unrestricted" battery use so printing works after idle time.
- **Receipt layout** (`utils/receipt-builder.ts`, plain monospace text): kitchen slip with no prices, a gap (`tearGapLines` blank lines, a `TEAR HERE` line, 2 blank lines), then the customer bill (outlet details, order number and time, payment mode, items (when prices include GST each line is printed without GST, so the lines add up to "Items (before GST)"; the item description prints under a line when Settings → Receipt allows it, and always on the kitchen slip), then, where they apply, "Items (before GST)" (or Subtotal when there is no GST), CGST, SGST, the order type charge and round off, then the grand total, footer), then `endBlankLines` blank lines. Width comes from `receiptWidth` (32 for 58mm).
- **Which route:** `PrintService.isAndroid()` decides (`utils/android-device.ts`). It is true when the user agent says Android, and also in Chrome's "Desktop site" mode (the user agent then hides Android, but the platform stays `Linux ...`, and the touchscreen and finger pointer stay). A Linux computer with a mouse is not matched. The Printer test page has a Device info box showing what a device reports.
- **Browser print (computers, and any device that is not Android):** the text is shown in a smooth monospace font (`utils/print-font.ts`), sized so the longest line fits the printable width of a 58mm page, whatever `receiptWidth` is. This path never uses RawBT.
- Amounts print as **`Rs.`**, not `₹`, because many thermal printers cannot print the rupee sign.
- A voided order's bill is marked `*** VOID ***`.
- **Printer test page:** Settings → Receipt → "Printer test page" (Admin only) prints a ruler and a sample receipt without making an order. Use it on every new printer or tablet.
- **Tested on:** Helett pocketPOS Lite 58mm through RawBT on an Android tablet (works, prints directly after the first permission). Direct printing without RawBT (Web Bluetooth/WebUSB, or a Capacitor app with a printer plugin) was discussed and parked; see section 11.
- iPhone/iPad cannot print through RawBT (Android only).

## 8. Firebase setup from scratch

Do this if you ever need to rebuild the project (or create a copy for another business). It is what was done for `crunchx-pos`.

1. **Create the project** at <https://console.firebase.google.com>: name it, turn Google Analytics off. Stay on the free **Spark** plan.
2. **Hosting:** Build → Hosting → Get started (click through the CLI steps). The default site id equals the project id.
3. **Register a web app:** Project overview → Add app → Web (`</>`), no Hosting option. Copy the `firebaseConfig` into `src/app/data/firebase-config.ts`. These values are not secrets: they only identify the project. The data is protected by login and the rules.
4. **Authentication:** Build → Authentication → Get started → turn on **Email/Password** (leave "Email link" off). Add the first users (Users → Add user). Use real inboxes: password-reset emails go there.
5. **Firestore:** Build → Firestore Database → Create database → **Standard edition**, database id `(default)`, location **`asia-south1` (Mumbai)** (cannot be changed later), **production mode**. Skip scheduled backups (they need the paid plan).
6. **User records:** in Firestore, create collection `users`, and for each login a document whose **ID is the user's UID** (copy it from Authentication → Users) with two string fields: `role` (`admin` or `counter`) and `outletId` (`main`). Field names are case-sensitive.
7. **Rules:** `firebase deploy --only firestore:rules`.
8. **Deploy the app:** `npm run build`, then `firebase deploy --only hosting`.
9. **First run:** sign in as the admin, Menu → "Load default menu", then fill in Settings (outlet details, receipt footer).
10. **Optional custom domain:** Hosting → Add custom domain, add the DNS records Firebase shows, and add the domain to Authentication → Settings → Authorized domains. The `...web.app` address keeps working.

The Firebase CLI is already linked through `.firebaserc` (default project `crunchx-pos`) and `firebase.json` (`hosting.site = crunchx-pos`).

## 9. Day-to-day operations

**Add a login (cashier or another admin)**
1. Console → Authentication → Users → Add user (email, password). Copy the **User UID**.
2. Console → Firestore → `users` → Add document. Document ID = the UID. Fields: `role` = `counter` or `admin`, `outletId` = `main`.
3. Tell them to sign in. Without the `users` document the app says "This login has no role set up".

**Reset a password:** the person taps "Forgot password?" on the sign-in screen (types their email first). Or Authentication → Users → ⋮ next to the login.
**Switch a login off:** Authentication → Users → ⋮ → Disable account (and delete their `users` document if they have left).

**Several devices, one login (sessions)**
- **Sessions are independent.** Firebase Auth allows any number of devices to be signed in with the same login at once. Signing in on a second device does **not** sign out the first. A session ends only when that device signs out, its browser data is cleared, or the account is disabled or deleted.
- **Data is shared, screens are not live.** All devices read and write the same Firestore data, but `MenuService` and `SettingsService` load once per page load and there are no live listeners. A menu, price, sold-out or Settings change made on one device shows on the others after a page refresh or reopening the app. The Orders screen has a Refresh button.
- **Order numbers stay unique** across devices because of the counter transaction (section 2, step 6).
- **Role change:** the role is read from `users/{uid}` when the app starts or someone signs in, so a device picks up a new role after a refresh or a new sign-in. The security rules read the record on every request, so the new role (or a deleted record) is enforced at once on the server.
- **Password change:** an already signed-in device can keep working for up to about an hour (the lifetime of its login token). The new password is needed at the next sign-in.
- **Cutting someone off:** there is no "sign out everywhere" in the app. Delete their `users/{uid}` document (every database request is refused immediately; the app then shows the load error or signs them out) and disable the login in Authentication. Disabling alone stops new sign-ins, but a device that is already signed in can keep reading and writing for up to about an hour.
- **Audit trail:** each order stores `billedBy` and, when voided, `voidedBy` (the login email), and every Settings, menu and category change is written to the change log with the person, the time and the old and new values (Settings → History). Give each person their own login instead of sharing one, so these mean something. The log starts empty; nothing before it was recorded.

**Add a second outlet (for example a franchise)**
- Choose an id such as `outlet2`. Create the person's login with `outletId = outlet2`.
- When they sign in, everything is scoped to `outlets/outlet2/...` automatically and the rules keep outlets apart. They start with an empty menu: "Load default menu" or import a menu file, then fill in Settings.
- There is no *master* role yet, so a franchise owner sees only their own outlet, and you cannot yet see all outlets in one place.

**Backups.** The free plan has no automatic Firestore backups. Download **Reports → Download orders (CSV)** regularly (monthly is sensible) and **Menu → Export** after big menu changes. Keep the files somewhere safe.

**Updating the app:** change code, run the tests, test it on dev first (section 1), then `npm run build` and `firebase deploy --only hosting --project live`. Users get it on their next refresh.

**Editing the Help pages:** the text is in `src/app/data/help-content.ts`. Update it whenever a feature or setting changes.

## 10. Free-plan limits and cost model

Firestore on Spark per day: **50,000 reads, 20,000 writes, 20,000 deletes**. The "day" starts at midnight US Pacific, about **1:30 PM IST**. When a limit is hit, Firestore answers `resource-exhausted` until the day restarts; the app shows a clear message.

Rough usage at about 200 orders a day:
- App load: about 30 reads (menu, settings, user record). A security-rule lookup of the user record counts as one extra read per request.
- Placing an order: 2 writes (counter + order) and about 2 reads. 200 orders = about 400 writes.
- Orders screen: one read per order shown (about 200 for a busy day). Reports: one read per order in the range (31 days is roughly 6,000 reads).
- So normal use stays well under 10% of the limits. The expensive actions are long report ranges and refreshing in a loop.

`ReadCounterService` counts reads **on that device only** (an estimate, other devices add more) and `StatusBanner` shows a yellow strip at `readWarningPercent` of 50,000. The report range is capped by `maxReportDays`.

If the outlet ever outgrows this, upgrading to the pay-as-you-go **Blaze** plan keeps the same free quotas and bills only beyond them; it would also unlock scheduled backups and Cloud Functions (for example creating logins from inside the app).

### What kind of database is Firestore?

Firestore is a **NoSQL document database**. Data lives in *collections* (like folders, e.g. `orders`), and each collection holds *documents* (JSON-like records with fields, e.g. `total: 55`). Documents have path-like addresses such as `outlets/main/orders/20261228-103`.

What that means for this project:
- **No joins.** Each order stores its own copy of the item names, prices and totals. Old bills therefore never change when the menu is edited later.
- **No SQL.** Firestore cannot `SUM` or `GROUP BY` for us, so Reports downloads the orders in the date range and adds them up in the browser. This is why the reads (and the read counter) matter.
- **No fixed schema.** Firestore does not stop a document from having odd fields. The app code and `firestore.rules` keep the data consistent.
- **Simple queries only.** We filter orders on one field (`isoDate`) and sort in the app, so Firestore's automatic indexes are enough and there is no `firestore.indexes.json`. If a future query filters on one field and sorts on another, Firestore shows an error with a link to create the index; add the file then.

### How much data fits on the free plan?

The free plan stores **1 GiB** (not 10 GB; 10 GiB a month is the *outbound transfer* limit, and 10 GB is the Hosting file storage, which the app barely uses).

An order document, including its automatic index entries, is roughly **1 to 2 KB**. This is an estimate; check the real figure in Firebase console → Firestore → Usage.

| Size per order | Orders in 1 GiB | Time at 200 orders a day |
|---|---|---|
| 1 KB | about 1,000,000 | about 13 years |
| 1.5 KB | about 700,000 | about 9.5 years |
| 2 KB | about 500,000 | about 7 years |

The menu, settings and counters are tiny and do not change this. In practice the **daily reads and writes** run out long before the storage does, and at 200 orders a day even those stay well under the limits (see above).

### Checking real usage

- **Firebase console → Firestore → Usage:** reads, writes and deletes per hour. Console browsing counts too, so a day of testing shows more than real use.
- **Firebase console → Firestore → Query Insights:** which queries ran, how many reads each used and how long they took. It is a monitoring page only; nothing in the repo defines it. Our own queries are in `firestore-menu-storage.ts`, `firestore-order-storage.ts` and `firestore-settings-storage.ts`.

## 11. Design decisions and why

- **Firebase, online-first, no backend of our own.** Free, no server to maintain, and the owner wants the same data on the tablet and phone. The cost is that the counter needs internet; it does not work offline.
- **Roles from Firestore (`users/{uid}`), logins created in the console.** Cloud Functions (needed to create users or set custom claims from the app) require the paid plan. Hand-made user records are a few clicks and rarely needed.
- **Orders are immutable; voiding is the only change.** Nobody can quietly edit past sales. Wrong order? Void it and enter a new one. The rules enforce this, not just the UI.
- **Snapshot copies inside orders.** An order stores its own item names, prices and option names, so deleting a menu item or renaming "UPI" never alters history, and options can be deleted freely.
- **One transaction for the order number.** Numbers 101, 102... are unique per day across devices.
- **Storage abstraction.** Swapping `localStorage` for Firestore was a one-line change per storage; tests run against fast Local fakes.
- **RawBT instead of printing directly.** Browsers cannot reach classic-Bluetooth printers. RawBT is proven and keeps reconnecting and encoding out of our code. Alternatives, if it ever becomes annoying: Web Bluetooth/WebUSB (depends on what the printer supports) or a Capacitor Android app with a printer plugin (needs Android Studio, an APK per update). Neither is needed today.
- **`Rs.` on receipts**, because ₹ often prints as garbage on thermal printers.
- **No hard-coding of owner-facing options:** categories, order types, payment modes, void reasons, receipt text, even printer width and report range are data.
- **IST everywhere** for business days, using `Intl` with `Asia/Kolkata`.
- **Our own date picker, dropdown and confirm popups** instead of native ones, for a consistent look on every device.
- **Rejected on purpose:** an hourly sales chart (too much for 200 orders a day), Zoho data import (deferred; starting fresh), a master/franchise screen (role designed, UI not built).

## 12. Gotchas and troubleshooting

| Symptom | Cause / fix |
|---|---|
| A device shows an old menu or old behaviour after a deploy | It is running a cached older version. Hard refresh (Ctrl+Shift+R). Pages are now served `no-cache`, so a normal refresh is enough going forward. |
| "This login has no role set up" | The login has no `users/{uid}` document, or `role`/`outletId` is misspelt (case matters: `outletId`). |
| Menu empty on a fresh device | The menu lives in Firestore. Admin: Menu → Load default menu once. |
| A menu, price or setting changed on one device is not showing on another | Menu and settings load once per page load (no live updates). Refresh the page or reopen the app on the other device. See "Several devices, one login" in section 9. |
| A person was signed in on a second device and the first one is still signed in | Expected. Sessions are independent; each device signs out on its own. See section 9. |
| Red strip "Could not load the data" | Internet down, or the daily quota is used up. Tap Retry. |
| "The free daily limit ... is used up" | Firestore quota hit. Resets about 1:30 PM IST. See section 10. |
| Order not saved after a rules change | Run `npm run test:rules`; a rule probably refuses a field. Remember `ignoreUndefinedProperties` is on in `firebase-app.ts` (undefined fields are dropped on save). |
| `npm run test:rules` fails with a Java message | Newer `firebase-tools` need Java 25. The script pins `firebase-tools@13` for Java 11. |
| Printing opens the browser's print window | RawBT is only used on Android. On a computer, switch off "Print the receipt as soon as an order is saved" in Settings → Receipt while testing. |
| Nothing prints on the tablet | Printer off/no paper/not connected in RawBT; RawBT not installed; Chrome's "open in RawBT" was not allowed. Reprint from Orders after fixing. The order itself is already saved. |
| A browser tab shows data from the previous person | Sign-out reloads the page on purpose so no session data stays in memory. |
| Dev build warns about bundle size | The Firebase SDK is large. Budgets in `angular.json` are warning 1 MB, error 1.5 MB. |

## 13. Known limits and roadmap

- Needs internet at the counter (online-first). No offline queue.
- The read counter is per device, so it underestimates the real total.
- No automatic backups on the free plan (use the CSV and menu exports).
- The *master* role and a multi-outlet overview are not built.
- GST is built but **switched off** until the owner turns it on in Settings → Orders. It is one outlet-wide rate (no per-item rates, no HSN codes, no separate tax invoice layout). Whether the outlet may collect GST, which rate applies, are for the owner and their accountant to decide.
- Left out of version 1 on purpose: item notes, discounts, a free-item toggle, customer records (name or phone) and inventory. An order is also the invoice: one record, one number.
- Not done: cash "amount received / change" on Billing, a PWA install prompt, importing Zoho history. Reports charts do not use the category colours.
- Parked ideas: a Capacitor Android app with direct printing; a Hindi version of the Help pages.

## 14. Where do I change X?

| I want to change... | Look at |
|---|---|
| Starting menu / its prices | `data/default-menu.ts` (only used by "Load default menu"; day-to-day edits are in the Menu screen) |
| Starting settings values | `data/default-settings.ts` |
| Add a new setting | `models/settings.model.ts`, `data/default-settings.ts`, the Settings page (`settings-page.ts/.html`), then use it where needed; update `help-content.ts` |
| Receipt layout | `utils/receipt-builder.ts` (and its spec) |
| GST maths | `utils/order-amounts.ts` (and its spec); the bill lines on screen are `components/bill-breakdown` |
| How reports are worked out | `utils/report-builder.ts` |
| CSV columns (the last two are Billed by and Voided by) | `utils/orders-csv.ts` |
| Category colours | `utils/category-tones.ts` |
| Who can see which screen | `navigation.ts` and `app.routes.ts` (keep the two in step) |
| What is written to the change log, and its wording | `utils/change-log.ts` (and its spec); the History tab is `components/change-history` |
| Security rules | `firestore.rules`, then `npm run test:rules` |
| Where data is saved | `services/firestore-*-storage.ts` and the bindings in `app.config.ts` |
| Colours, fonts, chart colours | `src/styles.css` |
| Help text | `data/help-content.ts` |
| Firebase project / config | `data/firebase-config.ts`, `.firebaserc`, `firebase.json` |

## 15. House rules for contributing

These came from the owner and are part of the project. The full coding standards (style, folder layout, architecture, UI, tests and a done-checklist) are in [AGENTS.md](AGENTS.md), which AI coding tools read automatically. The short version:

- **Plain, readable code.** Write it the way a developer with a few years of experience would: no clever one-liners. If a one-liner becomes three clear lines, use the three.
- **A short comment on every function** saying what it does.
- **Nothing the owner may want to change is hard-coded.** Put it in Settings or the menu data.
- **Responsive from the start.** Every screen must work on a phone, a tablet and a desktop. Check all three sizes before calling a screen done.
- **Tests with the logic.** Pure logic goes in `utils/` with a spec next to it. Run `ng test`, `npm run test:rules` (if you touched the rules) and `npm run build` before deploying.
- **Format with Prettier** (print width 100, single quotes) from the project root.
- Keep `help-content.ts` and this README in step with the app.
