// Tests the Firestore security rules against the local Firestore emulator.
// Run with:  npm run test:rules
import { readFileSync } from 'node:fs';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
} from '@firebase/rules-unit-testing';
import { deleteDoc, doc, getDoc, setDoc, updateDoc, writeBatch } from 'firebase/firestore';

const environment = await initializeTestEnvironment({
  projectId: 'crunchx-rules-test',
  firestore: { rules: readFileSync('firestore.rules', 'utf8') },
});

let passed = 0;
let failed = 0;

// Runs one check and prints whether it did what we expect.
async function check(name, work) {
  try {
    await work();
    passed++;
    console.log('  ok   ' + name);
  } catch (error) {
    failed++;
    console.log('  FAIL ' + name + ' -> ' + error.message.split('\n')[0]);
  }
}

// Puts the starting data in place (the rules are switched off while doing this).
async function seed(counterCanVoid) {
  await environment.clearFirestore();
  await environment.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore();
    await setDoc(doc(db, 'users/admin1'), { role: 'admin', outletId: 'main' });
    await setDoc(doc(db, 'users/counter1'), { role: 'counter', outletId: 'main' });
    await setDoc(doc(db, 'users/otherAdmin'), { role: 'admin', outletId: 'other' });
    await setDoc(doc(db, 'outlets/main/settings/general'), { counterCanVoid });
    await setDoc(doc(db, 'outlets/main/menu/item1'), { name: 'Classic', price: 65 });
    await setDoc(doc(db, 'outlets/main/counters/2026-12-28'), { lastNumber: 101 });
    await setDoc(doc(db, 'outlets/main/orders/20261228-101'), makeOrder(101));
    await setDoc(doc(db, 'outlets/main/changeLog/entry1'), makeLogEntry('entry1'));
  });
}

// A change log entry with the fields the app saves.
function makeLogEntry(id, changedBy = 'admin@example.com') {
  return {
    id,
    changedAt: '2026-12-28T10:00:00.000Z',
    isoDate: '2026-12-28',
    changedBy,
    area: 'settings',
    summary: 'Settings changed: Receipt width (characters)',
    changes: [{ field: 'Receipt width (characters)', from: '32', to: '39' }],
  };
}

// A saved order with the fields the app saves.
function makeOrder(number) {
  return {
    id: `20261228-${number}`,
    orderNumber: number,
    isoDate: '2026-12-28',
    createdAt: '2026-12-28T10:00:00.000Z',
    lines: [{ name: 'Classic', quantity: 1, unitPrice: 65 }],
    subtotal: 65,
    extraCharge: 0,
    total: 65,
  };
}

// Saves order number `number` and moves the day's counter to it, in one step like the app does.
async function placeOrder(db, number, orderOverrides = {}, counterNumber = number) {
  const batch = writeBatch(db);
  batch.set(doc(db, 'outlets/main/counters/2026-12-28'), { lastNumber: counterNumber });
  batch.set(doc(db, `outlets/main/orders/20261228-${number}`), {
    ...makeOrder(number),
    ...orderOverrides,
  });
  await batch.commit();
}

const asAdmin = () =>
  environment.authenticatedContext('admin1', { email: 'admin@example.com' }).firestore();
const asCounter = () =>
  environment.authenticatedContext('counter1', { email: 'counter@example.com' }).firestore();
const asOtherAdmin = () =>
  environment.authenticatedContext('otherAdmin', { email: 'other@example.com' }).firestore();
const asNobody = () => environment.unauthenticatedContext().firestore();
const asStranger = () => environment.authenticatedContext('nobodyKnows').firestore();

console.log('Reading');
await seed(false);
await check('signed-out person cannot read anything', async () => {
  await assertFails(getDoc(doc(asNobody(), 'users/admin1')));
  await assertFails(getDoc(doc(asNobody(), 'outlets/main/menu/item1')));
  await assertFails(getDoc(doc(asNobody(), 'outlets/main/orders/20261228-101')));
});
await check("a person can read their own user record, not somebody else's", async () => {
  await assertSucceeds(getDoc(doc(asCounter(), 'users/counter1')));
  await assertFails(getDoc(doc(asCounter(), 'users/admin1')));
});
await check('nobody can change user records', async () => {
  await assertFails(setDoc(doc(asAdmin(), 'users/counter1'), { role: 'admin', outletId: 'main' }));
  await assertFails(
    setDoc(doc(asCounter(), 'users/counter1'), { role: 'admin', outletId: 'main' }),
  );
});
await check('counter and admin read the menu, settings and orders of their outlet', async () => {
  for (const db of [asCounter(), asAdmin()]) {
    await assertSucceeds(getDoc(doc(db, 'outlets/main/menu/item1')));
    await assertSucceeds(getDoc(doc(db, 'outlets/main/settings/general')));
    await assertSucceeds(getDoc(doc(db, 'outlets/main/orders/20261228-101')));
  }
});
await check("another outlet's people cannot read this outlet", async () => {
  await assertFails(getDoc(doc(asOtherAdmin(), 'outlets/main/menu/item1')));
  await assertFails(getDoc(doc(asOtherAdmin(), 'outlets/main/orders/20261228-101')));
});
await check('a login without a user record cannot read anything', async () => {
  await assertFails(getDoc(doc(asStranger(), 'outlets/main/menu/item1')));
});

console.log('Menu and settings');
await check('only the admin can change the menu and settings', async () => {
  await assertSucceeds(
    setDoc(doc(asAdmin(), 'outlets/main/menu/item2'), { name: 'New', price: 10 }),
  );
  await assertSucceeds(
    setDoc(doc(asAdmin(), 'outlets/main/settings/general'), { counterCanVoid: false }),
  );
  await assertFails(setDoc(doc(asCounter(), 'outlets/main/menu/item3'), { name: 'X', price: 1 }));
  await assertFails(updateDoc(doc(asCounter(), 'outlets/main/menu/item1'), { price: 1 }));
  await assertFails(deleteDoc(doc(asCounter(), 'outlets/main/menu/item1')));
  await assertFails(
    setDoc(doc(asCounter(), 'outlets/main/settings/general'), { counterCanVoid: true }),
  );
  await assertFails(
    setDoc(doc(asOtherAdmin(), 'outlets/main/menu/item4'), { name: 'X', price: 1 }),
  );
});

console.log('Placing orders');
await seed(false);
await check('counter can place the next order (number and counter move together)', async () => {
  await assertSucceeds(placeOrder(asCounter(), 102));
});
await check('the first order of a new day must be number 101', async () => {
  const db = asCounter();
  const batch = writeBatch(db);
  batch.set(doc(db, 'outlets/main/counters/2026-12-29'), { lastNumber: 101 });
  batch.set(doc(db, 'outlets/main/orders/20261229-101'), {
    ...makeOrder(101),
    id: '20261229-101',
    isoDate: '2026-12-29',
  });
  await assertSucceeds(batch.commit());
});
await check('an order that skips a number is refused', async () => {
  await seed(false);
  await assertFails(placeOrder(asCounter(), 105, {}, 105));
});
await check('an order whose number does not match the counter is refused', async () => {
  await seed(false);
  await assertFails(placeOrder(asCounter(), 102, {}, 103));
});
await check('an order without moving the counter is refused', async () => {
  await seed(false);
  await assertFails(setDoc(doc(asCounter(), 'outlets/main/orders/20261228-102'), makeOrder(102)));
});
await check('an order that arrives already voided is refused', async () => {
  await seed(false);
  await assertFails(
    placeOrder(asCounter(), 102, { voidedAt: '2026-12-28T11:00:00.000Z', voidReason: '' }),
  );
});
await check('an order with no items is refused', async () => {
  await seed(false);
  await assertFails(placeOrder(asCounter(), 102, { lines: [] }));
});
await check('an order may say who billed it, but only with the signed-in email', async () => {
  await seed(false);
  await assertSucceeds(placeOrder(asCounter(), 102, { billedBy: 'counter@example.com' }));
  await assertFails(placeOrder(asCounter(), 103, { billedBy: 'admin@example.com' }));
});
await check('the counter cannot be set back or deleted', async () => {
  await seed(false);
  await assertFails(
    setDoc(doc(asCounter(), 'outlets/main/counters/2026-12-28'), { lastNumber: 100 }),
  );
  await assertFails(deleteDoc(doc(asCounter(), 'outlets/main/counters/2026-12-28')));
});
await check('someone from another outlet cannot place an order here', async () => {
  await seed(false);
  await assertFails(placeOrder(asOtherAdmin(), 102));
});

await check('the first order of a day uses the first order number from Settings', async () => {
  await seed(false);
  await environment.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), 'outlets/main/settings/general'), {
      counterCanVoid: false,
      firstOrderNumber: 500,
    });
  });
  const db = asCounter();
  const wrong = writeBatch(db);
  wrong.set(doc(db, 'outlets/main/counters/2026-12-29'), { lastNumber: 101 });
  wrong.set(doc(db, 'outlets/main/orders/20261229-101'), {
    ...makeOrder(101),
    id: '20261229-101',
    isoDate: '2026-12-29',
  });
  await assertFails(wrong.commit());
  const right = writeBatch(db);
  right.set(doc(db, 'outlets/main/counters/2026-12-29'), { lastNumber: 500 });
  right.set(doc(db, 'outlets/main/orders/20261229-500'), {
    ...makeOrder(500),
    id: '20261229-500',
    isoDate: '2026-12-29',
  });
  await assertSucceeds(right.commit());
});
await check('the first order still works when Settings were never saved', async () => {
  await seed(false);
  await environment.withSecurityRulesDisabled(async (context) => {
    await deleteDoc(doc(context.firestore(), 'outlets/main/settings/general'));
  });
  const db = asCounter();
  const batch = writeBatch(db);
  batch.set(doc(db, 'outlets/main/counters/2026-12-29'), { lastNumber: 101 });
  batch.set(doc(db, 'outlets/main/orders/20261229-101'), {
    ...makeOrder(101),
    id: '20261229-101',
    isoDate: '2026-12-29',
  });
  await assertSucceeds(batch.commit());
});

console.log('Editing and voiding orders');
const VOID = { voidedAt: '2026-12-28T12:00:00.000Z', voidReason: 'Wrong item' };
await check('nobody can edit or delete a saved order', async () => {
  await seed(true);
  await assertFails(updateDoc(doc(asAdmin(), 'outlets/main/orders/20261228-101'), { total: 1 }));
  await assertFails(updateDoc(doc(asCounter(), 'outlets/main/orders/20261228-101'), { total: 1 }));
  await assertFails(deleteDoc(doc(asAdmin(), 'outlets/main/orders/20261228-101')));
  await assertFails(deleteDoc(doc(asCounter(), 'outlets/main/orders/20261228-101')));
});
await check('admin can void an order', async () => {
  await seed(false);
  await assertSucceeds(updateDoc(doc(asAdmin(), 'outlets/main/orders/20261228-101'), VOID));
});
await check('voiding must not change anything else along with it', async () => {
  await seed(false);
  await assertFails(
    updateDoc(doc(asAdmin(), 'outlets/main/orders/20261228-101'), { ...VOID, total: 1 }),
  );
});
await check('a void may say who did it, but only with the signed-in email', async () => {
  await seed(true);
  await assertFails(
    updateDoc(doc(asCounter(), 'outlets/main/orders/20261228-101'), {
      ...VOID,
      voidedBy: 'admin@example.com',
    }),
  );
  await assertSucceeds(
    updateDoc(doc(asCounter(), 'outlets/main/orders/20261228-101'), {
      ...VOID,
      voidedBy: 'counter@example.com',
    }),
  );
});
await check('an order cannot be voided twice', async () => {
  await seed(false);
  await assertSucceeds(updateDoc(doc(asAdmin(), 'outlets/main/orders/20261228-101'), VOID));
  await assertFails(
    updateDoc(doc(asAdmin(), 'outlets/main/orders/20261228-101'), { ...VOID, voidReason: 'Other' }),
  );
});
await check('counter cannot void while the setting is off', async () => {
  await seed(false);
  await assertFails(updateDoc(doc(asCounter(), 'outlets/main/orders/20261228-101'), VOID));
});
await check('counter can void when the owner switched the setting on', async () => {
  await seed(true);
  await assertSucceeds(updateDoc(doc(asCounter(), 'outlets/main/orders/20261228-101'), VOID));
});
await check("an admin of another outlet cannot void this outlet's orders", async () => {
  await seed(true);
  await assertFails(updateDoc(doc(asOtherAdmin(), 'outlets/main/orders/20261228-101'), VOID));
});

console.log('Change log');
await check('the owner can add a change log entry with their own email', async () => {
  await seed(false);
  await assertSucceeds(
    setDoc(doc(asAdmin(), 'outlets/main/changeLog/entry2'), makeLogEntry('entry2')),
  );
});
await check("a change log entry cannot carry somebody else's email", async () => {
  await seed(false);
  await assertFails(
    setDoc(
      doc(asAdmin(), 'outlets/main/changeLog/entry2'),
      makeLogEntry('entry2', 'counter@example.com'),
    ),
  );
});
await check('the owner can read the change log', async () => {
  await seed(false);
  await assertSucceeds(getDoc(doc(asAdmin(), 'outlets/main/changeLog/entry1')));
});
await check('a counter login cannot read or add change log entries', async () => {
  await seed(false);
  await assertFails(getDoc(doc(asCounter(), 'outlets/main/changeLog/entry1')));
  await assertFails(
    setDoc(
      doc(asCounter(), 'outlets/main/changeLog/entry2'),
      makeLogEntry('entry2', 'counter@example.com'),
    ),
  );
});
await check('change log entries cannot be edited or deleted, even by the owner', async () => {
  await seed(false);
  await assertFails(updateDoc(doc(asAdmin(), 'outlets/main/changeLog/entry1'), { summary: 'x' }));
  await assertFails(deleteDoc(doc(asAdmin(), 'outlets/main/changeLog/entry1')));
});
await check("an admin of another outlet cannot read or add this outlet's change log", async () => {
  await seed(false);
  await assertFails(getDoc(doc(asOtherAdmin(), 'outlets/main/changeLog/entry1')));
  await assertFails(
    setDoc(
      doc(asOtherAdmin(), 'outlets/main/changeLog/entry2'),
      makeLogEntry('entry2', 'other@example.com'),
    ),
  );
});

console.log(`\n${passed} passed, ${failed} failed`);
await environment.cleanup();
process.exit(failed === 0 ? 0 : 1);
