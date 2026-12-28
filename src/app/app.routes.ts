import { Routes } from '@angular/router';
import { authGuard } from './auth.guard';
import { AppShell } from './components/app-shell/app-shell';

// Maps each URL to its page. All pages except Login sit inside the AppShell frame.
// Pages are loaded only when first opened (loadComponent).
export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () => import('./pages/login-page/login-page').then((m) => m.LoginPage),
  },
  {
    path: '',
    component: AppShell,
    canActivate: [authGuard],
    children: [
      {
        path: '',
        pathMatch: 'full',
        loadComponent: () => import('./pages/billing-page/billing-page').then((m) => m.BillingPage),
      },
      {
        path: 'orders',
        loadComponent: () => import('./pages/orders-page/orders-page').then((m) => m.OrdersPage),
      },
      {
        path: 'menu',
        canActivate: [authGuard],
        data: { roles: ['admin'] },
        loadComponent: () => import('./pages/menu-page/menu-page').then((m) => m.MenuPage),
      },
      {
        path: 'reports',
        canActivate: [authGuard],
        data: { roles: ['admin'] },
        loadComponent: () => import('./pages/reports-page/reports-page').then((m) => m.ReportsPage),
      },
      {
        path: 'help',
        loadComponent: () => import('./pages/help-page/help-page').then((m) => m.HelpPage),
      },
      {
        path: 'print-test',
        canActivate: [authGuard],
        data: { roles: ['admin'] },
        loadComponent: () =>
          import('./pages/print-test-page/print-test-page').then((m) => m.PrintTestPage),
      },
      {
        path: 'settings',
        canActivate: [authGuard],
        data: { roles: ['admin'] },
        loadComponent: () =>
          import('./pages/settings-page/settings-page').then((m) => m.SettingsPage),
      },
    ],
  },
];
