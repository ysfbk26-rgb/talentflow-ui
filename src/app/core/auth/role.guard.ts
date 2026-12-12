import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import type { AppRole } from './auth.models';
import { AuthService } from './auth.service';

/**
 * Allows the route only when the session role is in allowedRoles.
 * UX only: the API enforces the same rules with @PreAuthorize.
 *
 *   { path: 'imports', canActivate: [roleGuard(['TRAINING'])], ... }
 */
export function roleGuard(allowedRoles: readonly AppRole[]): CanActivateFn {
  return () => {
    const auth = inject(AuthService);
    return auth.hasRole(...allowedRoles) || inject(Router).createUrlTree(['/forbidden']);
  };
}
