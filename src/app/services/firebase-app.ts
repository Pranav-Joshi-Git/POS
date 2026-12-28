import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { initializeFirestore } from 'firebase/firestore';
import { FIREBASE_CONFIG } from '../data/firebase-config';

// The one connection to Firebase, shared by everything that needs login or the database.
const firebaseApp = initializeApp(FIREBASE_CONFIG);

export const firebaseAuth = getAuth(firebaseApp);

// Fields that are not filled in (undefined, e.g. an item without a category) are simply left out when saving.
export const firestore = initializeFirestore(firebaseApp, { ignoreUndefinedProperties: true });
