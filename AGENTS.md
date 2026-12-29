# AGENTS.md

Working rules for AI coding agents and new developers on this repo. Read **README.md** first for the big picture (how an order travels, data model, roles, printing, deploy). This file is the short list of rules to follow while changing the code.

## The project in brief

POS web app for a single food outlet (CrunchX by Ram Bhandaar), 100-200 orders a day. Angular 22 (standalone, signals), TypeScript, Tailwind 4, Firebase (Auth, Firestore, Hosting) on the free Spark plan, no backend of our own. Online-first. Printing goes through the RawBT Android app to a 58mm Bluetooth printer. The owner maintains it himself, so readability matters more than cleverness.

## Safety first: dev and live

There are two Firebase projects: **dev** (`crunchx-pos-dev`) and **live** (`crunchx-pos`, real orders). See README section 1.

- `npm start` and `npm run build:staging` use **dev**. Only `npm run build` uses **live**.
- **Never deploy to live, and never read or change live data, unless the owner asks for it in that moment.** Deploying to dev is fine when testing is the goal.
- Always pass `--project dev` or `--project live` to `firebase deploy`, and read the project name in the output.
- Before a live deploy, make sure `dist` is a live build: `grep -rl "crunchx-pos-dev" dist/crunchx-pos/browser` must print nothing.
- Never put real passwords or secrets in code, tests, docs or commits. (The Firebase web config is public by design and is fine.)
- Do not commit or push unless asked. The `Context/` folder is the owner's private notes and is git-ignored.
- Ask before big or hard-to-undo steps. Agree the plan first, keep answers short, and say plainly when something is not feasible.

## Coding standards

### Style: plain and readable

Write code the way a developer with 3-4 years of experience would: easy to read, easy to maintain, correct.

- **No clever one-liners.** If a trick takes one line but the plain version takes three, use the three.
- **Clear, descriptive names** (`alreadyInCart`, `activeOrderTypes`, `getOrdersBetween`), not short or abbreviated ones.
- **Small functions, plain control flow** (`if`, `for`, simple `map`/`filter`). No showy abstractions, no jargon.
- **A short `//` comment above every function and class** saying what it does. Add inline comments only where the intent is not obvious.
- Format with Prettier (print width 100, single quotes): `npx prettier --write "src/**/*.{ts,html,css}"` from the project root.

### Angular

- **Standalone components only** (no NgModules), with a separate `.ts` and `.html` file (`templateUrl`).
- **Signals for state** (`signal`, `computed`). Use `inject()` instead of constructor injection. Declare fields `private readonly` or, when the template uses them, `protected readonly`.
- Template control flow is `@if` / `@for` (with `track`).
- Forms are reactive forms. Pages are lazy-loaded routes in `app.routes.ts`.
- Components stay thin: they show data and call services. Logic lives in services and in pure functions.

### Folder layout (by type, not by feature)

```
src/app/
  pages/        one folder per screen (billing-page, orders-page, ...)
  components/   one folder per reusable component
  services/     all services, including the storage classes
  models/       *.model.ts, types only
  utils/        pure functions (totals, dates, receipt text, CSV, errors) with their specs
  data/         seed and default data, limits, Firebase config, help text
```

Put every new file in the matching folder from the start. Specs (`*.spec.ts`) sit next to the file they test. Do not mix pages, services and models in one feature folder.

### Architecture rules

- **Pure logic goes in `utils/`** and is unit-tested (receipt builder, report builder, totals, dates, CSV). Keep it free of UI and Firebase.
- **Storage is behind abstract classes** (`MenuStorage`, `SettingsStorage`, `OrderStorage`, `AuthStorage`). Services talk to those. `app.config.ts` binds them to the Firestore versions. The `Local*` classes exist only for unit tests. A new kind of stored data needs an abstract class, a Firestore class and a Local fake.
- **Wrap database calls in `runDatabaseCall`** (`utils/database-error.ts`) so errors become readable messages, and report document reads to `ReadCounterService`.
- **Money is whole rupees, except CGST, SGST and round off, which can have paise.** Work those out in whole paise (`utils/order-amounts.ts`), never with floating-point sums, and keep the order total a whole rupee. Day boundaries and dates use India time through `utils/ist-date.ts`, never the device's timezone.
- **Orders are immutable.** An order may only be created or voided. Never edit or delete one. Each order stores its own copy of the item names, prices, order type and payment mode, so later edits never change history.
- **Nothing the owner may want to change is hard-coded.** Menu, prices, categories, outlet details, order types, payment modes, void reasons and tuning numbers are read from Settings or the menu data and are editable in the app. A value a developer must keep fixed becomes a Setting too, with an impact note on the Advanced tab. To add a setting: `models/settings.model.ts`, `data/default-settings.ts`, the Settings page, wherever it is used, then `help-content.ts`.
- **Roles:** `admin` and `counter`. Keep `navigation.ts`, the route `data.roles` in `app.routes.ts` and `firestore.rules` in step. Hiding a button is only convenience; the rules are the real protection.

### UI

- **Responsive from the start:** phone (under 768px), tablet (768-1279px), desktop (1280px+). On phones use full-screen sheets with a Back button instead of side panels, and the bottom bar for navigation. Check new UI at 390x844, 800x1280, 1280x800 and 1024x768 before calling it done.
- **Touch-friendly:** large tap targets (buttons at least `min-h-10`, main actions `min-h-12`).
- **Tailwind 4 with the theme colours** from `src/styles.css` (`bg-panel`, `text-ink`, `brand-orange`, `danger`, ...). **Every screen must work in light and dark mode** (`dark:` variants). Contrast matters: dark text on orange and yellow.
- **No native browser popups or pickers.** Use `ConfirmService` for "are you sure?", and the app's own `date-picker`, `select-dropdown` and `option-picker`. Never `alert`, `confirm`, `prompt`, or a native date or select input.
- **Yes/no settings use the toggle switch** (`app-toggle-switch`, same look as the theme toggle), not a checkbox. It works with `formControlName` like a checkbox does.
- Item cards are text only, no photos.
- Receipts print `Rs.`, not the rupee sign, in a monospace column whose width comes from Settings (32 by default).

### Security rules

`firestore.rules` is deployed and covered by `rules-tests/rules.test.mjs`. If a change touches how data is saved (new field, new collection, new role check), update the rules **and** the rule tests, and run `npm run test:rules`. The rules must still allow only: create-once order numbers from the daily counter, and a single void on an order.

### Tests

- Vitest. Spec files sit next to the code and use the global `describe`, `it`, `expect` (no imports).
- Test the pure logic and the services (using the `Local*` fakes). New behaviour comes with a spec.

## Before you say it is done

1. `npx prettier --write "src/**/*.{ts,html,css}"`
2. `npx ng test --watch=false` (all tests pass)
3. `npm run test:rules` if you touched `firestore.rules` or how data is saved
4. `npm run build` (no errors; bundle budget warning 1 MB, error 1.5 MB)
5. Update `src/app/data/help-content.ts` (the Counter guide lists only what a Counter sees; the Admin guide covers everything) and the README, so they match the app.
6. For UI changes, look at it at phone, tablet and desktop widths, light and dark.

Where things live: README section 14, "Where do I change X?".
