import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { firstValueFrom, Observable } from 'rxjs';
import { authGuard } from './auth.guard';

describe('authGuard', () => {
  beforeEach(() => TestBed.configureTestingModule({
    providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
  }));

  it('checks the server instead of trusting a cached token', async () => {
    localStorage.setItem('auth_token', 'stale-token');
    const result = TestBed.runInInjectionContext(() => authGuard({} as never, { url: '/master-fund' } as never));
    const promise = firstValueFrom(result as Observable<unknown>);
    TestBed.inject(HttpTestingController).expectOne('/api/auth/me').flush({}, { status: 401, statusText: 'Unauthorized' });
    expect(TestBed.inject(Router).serializeUrl(await promise as never)).toBe('/login?returnUrl=%2Fmaster-fund');
    expect(localStorage.getItem('auth_token')).toBeNull();
    TestBed.inject(HttpTestingController).verify();
  });
});
