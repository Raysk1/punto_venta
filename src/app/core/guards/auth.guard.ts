import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

export const authGuard: CanActivateFn = (route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  const currentUser = auth.currentUser();

  if (currentUser) {
    // Check roles
    const requiredRoles = route.data?.['roles'] as string[];
    if (requiredRoles && !requiredRoles.includes(currentUser.role)) {
        // Role unauthorized: Redirect to POS
        return router.createUrlTree(['/pos']);
    }
    return true;
  }

  // Not logged in
  return router.createUrlTree(['/login']);
};
