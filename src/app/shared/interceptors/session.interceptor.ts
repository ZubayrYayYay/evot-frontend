import { inject } from '@angular/core';
import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';

export const sessionInterceptor: HttpInterceptorFn = (request, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  return next(request).pipe(catchError((error: HttpErrorResponse) => {
    if (request.url.startsWith('/api/') && auth.isLoggedIn() &&
        (error.status === 401 || error.error?.code === 'ACCOUNT_INACTIVE')) {
      auth.user.set(null);
      if (auth.runtime.setToken) auth.runtime.setToken(null);
      else auth.runtime.token = null;
      void router.navigate(['/login'], { queryParams: { returnUrl: router.url } });
    }
    return throwError(() => error);
  }));
};
