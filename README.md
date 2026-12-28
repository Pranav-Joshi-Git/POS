# CrunchX POS

A point-of-sale web app for **CrunchX by Ram Bhandaar**, a single food outlet doing roughly 100-200 orders a day.
It replaced a paid Zoho POS (about ₹700 a month) and runs on free tiers only: Firebase Spark plan, no backend of our own.

Live: <https://crunchx-pos.web.app> · Firebase project: `crunchx-pos`

This file is written as a hand-over (KT) document. If you have just cloned the repo, read it top to bottom once and you should be able to run, change, test and deploy everything.

| | |
|---|---|
| **App** | Angular 22 (standalone components, signals, reactive forms), TypeScript 6, Tailwind CSS 4 |
| **Data** | Cloud Firestore (Standard edition, region `asia-south1`, production mode) |
| **Login** | Firebase Authentication (email + password) |
| **Hosting** | Firebase Hosting (site `crunchx-pos`) |
| **Printing** | Helett pocketPOS Lite 58mm (203 DPI, Bluetooth + USB-C) through the RawBT Android app |
| **Tests** | 120 unit tests (Vitest via `ng test`) + 25 security-rule tests (Firestore emulator) |
| **Devices** | One counter Android tablet (Chrome), plus phones and a laptop for the owner. Fully responsive |

## Contents

1. [The story: how one order travels](#1-the-story-how-one-order-travels)
2. [How the code is organised](#2-how-the-code-is-organised)
3. [Data model (Firestore)](#3-data-model-firestore)
4. [Roles and security rules](#4-roles-and-security-rules)
5. [What is configurable and where](#5-what-is-configurable-and-where)
6. [Printing](#6-printing)
7. [Run, test, build, deploy](#7-run-test-build-deploy)
8. [Firebase setup from scratch](#8-firebase-setup-from-scratch)
9. [Day-to-day operations](#9-day-to-day-operations)
10. [Free-plan limits and cost model](#10-free-plan-limits-and-cost-model)
11. [Design decisions and why](#11-design-decisions-and-why)
12. [Gotchas and troubleshooting](#12-gotchas-and-troubleshooting)
13. [Known limits and roadmap](#13-known-limits-and-roadmap)
14. [Where do I change X?](#14-where-do-i-change-x)
15. [House rules for contributing](#15-house-rules-for-contributing)

---

## 1. The story: how one order travels

Follow one order from the counter to the monthly report. Almost every file in the project is touched on the way.

1. **Sign in.** A cashier opens the site and signs in with email and password (`login-page`). `FirebaseAuthStorage` signs in with Firebase Auth, then reads the person's record `users/{uid}` from Firestore to learn their **role** (`admin` or `counter`) and **outlet** (`outletId`). A login with no valid record is signed out straight away. `AuthService` keeps the result in a signal and tells `OutletSession` which outlet to use.
2. **Guards.** Every screen sits behind `authGuard`. Routes list the roles allowed (`data: { roles: [...] }`); a Counter who types `/reports` is sent back to Billing. The top bar and phone bottom bar only show the links a role may open (`navigation.ts`).
3. **Load.** `SettingsService` and `MenuService` load the outlet's settings and menu once (they wait on `OutletSession` until someone is signed in) and keep them in signals. If a load fails, `StatusBanner` shows a red strip with Retry.
4. **Billing.** The cashier taps items (`item-grid`) into the cart (`CartService`), picks an order type (Dine-In, Takeaway...) and taps a payment button (Cash, UPI...). Both lists are built from Settings, never from code.
5. **Confirm.** `order-confirm-dialog` shows the total. "Confirm & Print" calls `OrderService.placeOrder`, which copies the item names, prices, order type name, payment mode name and extra charge **into the order**, so later menu or settings edits never change history.
6. **Save.** `FirestoreOrderStorage.placeOrder` runs **one Firestore transaction**: read today's counter `counters/{YYYY-MM-DD}`, take the next number (101, 102...), write the counter and the order together. Two devices ordering at the same instant can never get the same number. The security rules double-check the numbering (section 4).
7. **Print.** Unless switched off in Settings, `PrintService` sends the 32-character receipt text to the RawBT app on the tablet, which prints it on the Bluetooth printer. One strip: kitchen slip (no prices), a "TEAR HERE" gap, then the customer bill. The printer has no cutter.
8. **Orders.** The Orders screen lists a day's orders. An order can be printed again or **voided** (reason required; "Other" needs a note). A void sets `voidedAt` and `voidReason`. Nothing else on an order can ever change, and orders can never be deleted.
9. **Reports.** The Reports screen reads the orders of a date range (`getOrdersBetween`), `buildReport` turns them into totals, charts and top items, and the owner can download the same orders as a CSV. Voided orders are excluded from sales but stay in the CSV, marked Voided.
10. **Guard rails.** `ReadCounterService` counts database reads on the device and `StatusBanner` warns at a chosen share of the free daily quota. Database errors are turned into readable messages (`database-error.ts`).

## 2. How the code is organised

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
- Money is whole rupees (numbers). Days are `YYYY-MM-DD` text in **IST** (`utils/ist-date.ts`), whatever timezone the device is in.
- Natives like the browser date picker and dropdown list were replaced with our own components on purpose (the owner found the native ones dated and inconsistent).
- Dark mode uses Tailwind's `dark:` variant with a `dark` class on the root; brand colours and chart colours are tokens in `src/styles.css`.

## 3. Data model (Firestore)

```
users/{uid}                              { role: 'admin' | 'counter', outletId: 'main' }
outlets/{outletId}/
    menu/{itemId}                        { id, category, name, description, price, available }
    settings/general                     the Settings object (below)
    settings/categories                  { names: ['CrunchX', 'Fries', ...] }   order = order shown
    counters/{YYYY-MM-DD}                { lastNumber: 107 }
    orders/{YYYYMMDD-NNN}                the Order object (below)
```

`users/{uid}` is created by hand in the console (section 9). `outletId` is `main` for the one outlet today; a second outlet is just another id.

**Order** (`models/order.model.ts`) - a self-contained snapshot, also the invoice:
`id` (`20261228-101`), `orderNumber`, `isoDate` (IST day), `createdAt` (ISO time), `orderType` + `orderTypeName`, `paymentMode` + `paymentModeName`, `lines[] { name, quantity, unitPrice, category }`, `subtotal`, `extraCharge`, `total`, and after a void `voidedAt` + `voidReason`.
Names and prices are **copied** into the order. That is why options and menu items can be edited or deleted freely without rewriting history.

**Settings** (`models/settings.model.ts`): `outletName`, `tagline`, `address`, `phone`, `gstin`, `fssaiNumber`, `receiptFooter`, `printAfterOrder`, `counterCanVoid`, `voidReasons[]`, `paymentModes[] { id, name, isActive }`, `orderTypes[] { id, name, charge, isActive }`, and the Advanced numbers `firstOrderNumber`, `receiptWidth`, `tearGapLines`, `endBlankLines`, `maxReportDays`, `readWarningPercent`.
Defaults live in `data/default-settings.ts`. `mergeSettings` fills anything missing in a saved document with its default, so adding a new setting never breaks an existing outlet.

## 4. Roles and security rules

Roles: **admin** (the outlet owner: everything for their outlet) and **counter** (billing and orders only). A third role, *master* (all outlets), is designed but not built.

All the real protection is in **`firestore.rules`**; hiding buttons in the UI is only convenience. The rules:

| Data | Read | Write |
|---|---|---|
| `users/{uid}` | only that person | nobody (set by hand in the console, so nobody can promote themselves) |
| `menu`, `settings` | anyone at that outlet | admin of that outlet |
| `counters/{day}` | anyone at that outlet | create only with the first order number; update only to `lastNumber + 1`; no delete |
| `orders/{id}` | anyone at that outlet | **create** only (see below); **update** only to void; no delete |

- A person only ever reaches the outlet named in their own `users` record.
- **Creating an order** must come with a counter update in the same commit: the rules use `getAfter()` to check `order.orderNumber == counter.lastNumber`. The order must not arrive already voided and must have items.
- **Voiding** may change exactly `voidedAt` and `voidReason`, once. Admin may always; a counter login may only when Settings has `counterCanVoid = true` (the rules read that setting).
- The first number of a day must equal the `firstOrderNumber` setting (101 if settings were never saved).

The rules are covered by `rules-tests/rules.test.mjs` (25 checks: signed-out access, cross-outlet access, role limits, numbering, immutability, void permission). **Run them after every change to `firestore.rules`.**

## 5. What is configurable and where

The owner should never need a developer for day-to-day changes. There are three places things live.

**In the app (Admin login)**
- Menu: items, prices, categories, sold-out status, import/export as `.json`.
- Settings → Outlet: name, tagline, address, phone, GSTIN, FSSAI.
- Settings → Orders: order types and their extra charge, payment modes, void reasons, whether the Counter may void. All are lists: add, rename, switch off, reorder, delete.
- Settings → Receipt: footer text, print automatically after an order, live receipt preview, link to the printer test page.
- Settings → Advanced (each field explains its impact on screen): first order number of the day, receipt width, blank lines above the tear line and after the bill, longest report range, read-warning level.

**In the Firebase console:** logins, passwords, roles, outlets.

**In the code (developer):** brand colours and logo, IST as the timezone, the built-in "Other" void reason (`data/void-reasons.ts`), the layout of the receipt (`utils/receipt-builder.ts`), the Firebase free-plan numbers (`data/firebase-limits.ts`), security rules, and new features.

Rule of thumb in this project: **nothing the owner might want to change is hard-coded.** If you add something like that, put it in Settings (or the menu data) and read it from there.

## 6. Printing

- **How it prints.** `PrintService.print(text)`: on Android it opens a `rawbt:base64,...` link, which hands the text to the **RawBT** app; on other devices it opens the browser's print window on a 58mm page. RawBT must be installed and the printer paired inside RawBT.
- **First use on a tablet:** Chrome asks once to open RawBT ("Always allow"). After that it prints silently. Set RawBT and Chrome to "Unrestricted" battery use so printing works after idle time.
- **Receipt layout** (`utils/receipt-builder.ts`, plain monospace text): kitchen slip with no prices, a gap (`tearGapLines` blank lines, a `TEAR HERE` line, 2 blank lines), then the customer bill (outlet details, order number and time, payment mode, items, extra charge, grand total, footer), then `endBlankLines` blank lines. Width comes from `receiptWidth` (32 for 58mm).
- Amounts print as **`Rs.`**, not `₹`, because many thermal printers cannot print the rupee sign.
- A voided order's bill is marked `*** VOID ***`.
- **Printer test page:** Settings → Receipt → "Printer test page" (Admin only) prints a ruler and a sample receipt without making an order. Use it on every new printer or tablet.
- **Tested on:** Helett pocketPOS Lite 58mm through RawBT on an Android tablet (works, prints directly after the first permission). Direct printing without RawBT (Web Bluetooth/WebUSB, or a Capacitor app with a printer plugin) was discussed and parked; see section 11.
- iPhone/iPad cannot print through RawBT (Android only).

## 7. Run, test, build, deploy

**Prerequisites:** Node.js (developed on v26) and npm. For deploying: the Firebase CLI (`npm install -g firebase-tools`, then `firebase login` with the Google account that owns the project).

```bash
npm install
npm start            # dev server, http://localhost:4200
npm run build        # production build into dist/crunchx-pos/browser
npm test             # unit tests (watch mode); add -- --watch=false for a single run
npm run test:rules   # Firestore security-rule tests (needs Java, see below)
npx prettier --write "src/**/*.{ts,html,css}"   # run from the project root
```

> The dev server talks to the **real** Firebase project (there is no emulator wiring in the app), so sign in with a real login and treat the data as live.

**Unit tests** (`*.spec.ts` next to the code) cover the pure logic: receipt builder, report builder, totals, date ranges, CSV, migration of old orders, settings merge, share slices, services and storages (with Local fakes), the help page.

**Rule tests** need Java for the Firestore emulator. The script uses `firebase-tools@13` through `npx` because newer Firebase CLI versions require Java 25, while this machine has Java 11. If you have Java 25+, you can swap it for plain `firebase emulators:exec`.

**Deploy**

```bash
npm run build
firebase deploy --only hosting                    # the app
firebase deploy --only firestore:rules            # security rules
firebase deploy --only firestore:rules,hosting    # both
```

`firebase.json` sends every URL to `index.html` (single-page app) and sets `Cache-Control: no-cache` on pages while keeping long caching on the hashed `.js`/`.css` files, so a refresh always picks up a new version. To roll back, open Firebase console → Hosting → release history → roll back.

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

**Add a second outlet (for example a franchise)**
- Choose an id such as `outlet2`. Create the person's login with `outletId = outlet2`.
- When they sign in, everything is scoped to `outlets/outlet2/...` automatically and the rules keep outlets apart. They start with an empty menu: "Load default menu" or import a menu file, then fill in Settings.
- There is no *master* role yet, so a franchise owner sees only their own outlet, and you cannot yet see all outlets in one place.

**Backups.** The free plan has no automatic Firestore backups. Download **Reports → Download orders (CSV)** regularly (monthly is sensible) and **Menu → Export** after big menu changes. Keep the files somewhere safe.

**Updating the app:** change code, run the tests, `npm run build`, `firebase deploy --only hosting`. Users get it on their next refresh.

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
- GST is stored and printed (GSTIN) but prices are treated as final amounts: decide whether menu prices include GST before turning GST on.
- Not done: cash "amount received / change" on Billing, category reordering, a transparent logo PNG for dark mode (a CSS filter is used), a PWA install prompt, importing Zoho history.
- Parked ideas: a Capacitor Android app with direct printing; a Hindi version of the Help pages.

## 14. Where do I change X?

| I want to change... | Look at |
|---|---|
| Starting menu / its prices | `data/default-menu.ts` (only used by "Load default menu"; day-to-day edits are in the Menu screen) |
| Starting settings values | `data/default-settings.ts` |
| Add a new setting | `models/settings.model.ts`, `data/default-settings.ts`, the Settings page (`settings-page.ts/.html`), then use it where needed; update `help-content.ts` |
| Receipt layout | `utils/receipt-builder.ts` (and its spec) |
| How reports are worked out | `utils/report-builder.ts` |
| CSV columns | `utils/orders-csv.ts` |
| Who can see which screen | `navigation.ts` and `app.routes.ts` (keep the two in step) |
| Security rules | `firestore.rules`, then `npm run test:rules` |
| Where data is saved | `services/firestore-*-storage.ts` and the bindings in `app.config.ts` |
| Colours, fonts, chart colours | `src/styles.css` |
| Help text | `data/help-content.ts` |
| Firebase project / config | `data/firebase-config.ts`, `.firebaserc`, `firebase.json` |

## 15. House rules for contributing

These came from the owner and are part of the project:

- **Plain, readable code.** Write it the way a developer with a few years of experience would: no clever one-liners. If a one-liner becomes three clear lines, use the three.
- **A short comment on every function** saying what it does.
- **Nothing the owner may want to change is hard-coded.** Put it in Settings or the menu data.
- **Responsive from the start.** Every screen must work on a phone, a tablet and a desktop. Check all three sizes before calling a screen done.
- **Tests with the logic.** Pure logic goes in `utils/` with a spec next to it. Run `ng test`, `npm run test:rules` (if you touched the rules) and `npm run build` before deploying.
- **Format with Prettier** (print width 100, single quotes) from the project root.
- Keep `help-content.ts` and this README in step with the app.
