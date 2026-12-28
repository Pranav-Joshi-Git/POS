import { UserRole } from './models/user.model';

const ALL_ROLES: UserRole[] = ['counter', 'admin'];
const ADMIN_ONLY: UserRole[] = ['admin'];

// Links shown in the top bar, in order, with the roles that may open each one.
// The same roles are set on the routes in app.routes.ts.
export const NAV_ITEMS = [
  { path: '/', label: 'Billing', roles: ALL_ROLES },
  { path: '/orders', label: 'Orders', roles: ALL_ROLES },
  { path: '/menu', label: 'Menu', roles: ADMIN_ONLY },
  { path: '/reports', label: 'Reports', roles: ADMIN_ONLY },
  { path: '/settings', label: 'Settings', roles: ADMIN_ONLY },
];
