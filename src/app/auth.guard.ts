import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { UserRole } from './models/user.model';
import { AuthService } from './services/auth.service';

// Guards a route. Nobody signed in goes to the login screen. If the route lists roles
// (route.data.roles), a person with another role is sent back to the Billing screen.
export const authGuard: CanActivateFn = async (route) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  await authService.whenReady();

  if (authService.user() === null) {
    return router.createUrlTree(['/login']);
  }

  const allowedRoles = route.data['roles'] as UserRole[] | undefined;
  if (allowedRoles && !authService.hasRole(allowedRoles)) {
    return router.createUrlTree(['/']);
  }
  return true;
};
