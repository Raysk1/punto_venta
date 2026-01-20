import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

export const guestGuard: CanActivateFn = (route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (auth.currentUser()) {
    // Si ya hay usuario, redirigir al POS
    return router.createUrlTree(['/pos']);
  }

  // Si no hay usuario, permitir acceso al Login
  return true;
};
