import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { PreloadAllModules, provideRouter, withPreloading } from '@angular/router';
import { routes } from './app.routes';
import { ChangeLogStorage } from './services/change-log-storage';
import { FirebaseAuthStorage } from './services/firebase-auth-storage';
import { FirestoreChangeLogStorage } from './services/firestore-change-log-storage';
import { AuthStorage } from './services/auth-storage';
import { FirestoreMenuStorage } from './services/firestore-menu-storage';
import { FirestoreOrderStorage } from './services/firestore-order-storage';
import { FirestoreSettingsStorage } from './services/firestore-settings-storage';
import { MenuStorage } from './services/menu-storage';
import { OrderStorage } from './services/order-storage';
import { SettingsStorage } from './services/settings-storage';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // Pages are downloaded the first time they are opened, so all of them are fetched quietly in
    // the background right after the app starts. Opening a page for the first time is then instant.
    provideRouter(routes, withPreloading(PreloadAllModules)),

    // Where the menu, settings, orders and the change log are stored.
    { provide: AuthStorage, useClass: FirebaseAuthStorage },
    { provide: MenuStorage, useClass: FirestoreMenuStorage },
    { provide: SettingsStorage, useClass: FirestoreSettingsStorage },
    { provide: OrderStorage, useClass: FirestoreOrderStorage },
    { provide: ChangeLogStorage, useClass: FirestoreChangeLogStorage },
  ],
};
