import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, UrlTree } from '@angular/router';
import { firstValueFrom, Observable, of, throwError } from 'rxjs';
import { SuperadminService } from '../services/superadmin.service';
import { setupGuard } from './setup.guard';

describe('setupGuard', () => {
  const setup = { checkSuperAdmin: vi.fn() };
  beforeEach(() => TestBed.configureTestingModule({ providers: [provideRouter([]), { provide: SuperadminService, useValue: setup }] }));
  const run = () => firstValueFrom(TestBed.runInInjectionContext(() => setupGuard({} as never, {} as never)) as Observable<boolean | UrlTree>);

  it('sends a fresh installation from login to setup', async () => {
    setup.checkSuperAdmin.mockReturnValue(of({ exists: false }));
    expect(TestBed.inject(Router).serializeUrl(await run() as UrlTree)).toBe('/create-super-admin');
  });
  it('keeps login available once an administrator exists', async () => {
    setup.checkSuperAdmin.mockReturnValue(of({ exists: true }));
    expect(await run()).toBe(true);
  });
  it('does not assume setup is available when the backend is unreachable', async () => {
    setup.checkSuperAdmin.mockReturnValue(throwError(() => ({ status: 503 })));
    expect(await run()).toBe(true);
  });
});
