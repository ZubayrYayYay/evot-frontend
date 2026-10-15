import { APP_RUNTIME } from '../services/runtime';
import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { SuperadminService } from '../services/superadmin.service';

export const setupGuard: CanActivateFn = () => {
  const router = inject(Router);
  // Initial administrator setup uses the browser CSRF session; keep native sign-in reachable.
  if (inject(APP_RUNTIME).native) return of(true);
  return inject(SuperadminService).checkSuperAdmin().pipe(
    map(({ exists }) => exists ? true : router.createUrlTree(['/create-super-admin'])),
    // A failed status request is not proof that no administrator exists.
    catchError(() => of(true)),
  );
};
