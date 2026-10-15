import { inject } from '@angular/core';
import { CanActivateChildFn, Router } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { AuthService } from '../services/auth.service';

export const authGuard: CanActivateChildFn = (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  return auth.ensureSession().pipe(
    map(() => {
      if (!auth.canVisit(state.url)) return router.createUrlTree(['/access-denied']);
      if (auth.runtime.native && !state.url.startsWith('/mobile')) {
        const path = state.url.split('?')[0];
        const target: Record<string, string> = {
          '/dashboard': '/mobile/home',
          '/fund-application': '/mobile/fund-application',
          '/allocation/vot': '/mobile/vot-allocation',
          '/allocation/sector': '/mobile/sector-allocation',
        };
        return router.parseUrl(target[path] ?? '/mobile/others' + path);
      }
      return true;
    }),
    catchError(() =>
      of(router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } })),
    ),
  );
};
