import { I18n } from '../../../shared/i18n/i18n';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { Settings } from './settings';
import { APP_RUNTIME } from '../../../shared/services/runtime';
import { AuthService } from '../../../shared/services/auth.service';
import { ThemeService } from '../../../shared/services/theme.service';
describe('Settings', () => {
  const runtime = { native: true, token: null, enablePush: vi.fn(), disablePush: vi.fn() };
  beforeEach(() => {
    vi.resetAllMocks();
    localStorage.removeItem('evot-language');
    TestBed.configureTestingModule({
      imports: [Settings],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: APP_RUNTIME, useValue: runtime },
      ],
    });
  });
  afterEach(() => {
    TestBed.inject(HttpTestingController).verify();
    localStorage.removeItem('evot-theme');
    localStorage.removeItem('evot-language');
  });
  function load() {
    const f = TestBed.createComponent(Settings);
    TestBed.inject(HttpTestingController)
      .expectOne('/api/notification-preferences')
      .flush({ email: true, push: false, email_available: false, push_available: true });
    f.detectChanges();
    return f;
  }
  it('saves the selected theme on this device', () => {
    const f = load();
    f.nativeElement.querySelectorAll('.theme-option')[1].click();
    expect(TestBed.inject(ThemeService).preference()).toBe('dark');
    expect(localStorage.getItem('evot-theme')).toBe('dark');
  });
  it('does not enable push when Android permission is denied', async () => {
    const f = load();
    runtime.enablePush.mockRejectedValue(new Error('Permission denied'));
    await f.componentInstance.save('push', true);
    expect(f.componentInstance.error()).toBe('Permission denied');
    expect(f.componentInstance.preferences()?.push).toBe(false);
    TestBed.inject(HttpTestingController).expectNone((r) => r.method === 'PUT');
  });
  it('registers the phone before saving opt-in and prevents duplicate saves', async () => {
    const f = load();
    runtime.enablePush.mockResolvedValue(undefined);
    const saved = f.componentInstance.save('push', true);
    void f.componentInstance.save('push', true);
    await Promise.resolve();
    expect(runtime.enablePush).toHaveBeenCalledTimes(1);
    TestBed.inject(HttpTestingController)
      .expectOne('/api/notification-preferences')
      .flush({ email: true, push: true, push_available: true });
    await saved;
    expect(f.componentInstance.preferences()?.push).toBe(true);
  });
  it('saves language to the account and immediately updates the page', () => {
    const f = load();
    const select: HTMLSelectElement = f.nativeElement.querySelector('select');
    select.value = 'ms';
    select.dispatchEvent(new Event('change'));
    const request = TestBed.inject(HttpTestingController).expectOne('/api/preferences/language');
    expect(request.request.body).toEqual({ locale: 'ms' });
    expect(TestBed.inject(I18n).language()).toBe('en');
    request.flush({ locale: 'ms' });
    f.detectChanges();
    expect(f.nativeElement.textContent).toContain('Tetapan');
    expect(localStorage.getItem('evot-language')).toBe('ms');
  });
  it('restores the displayed selection when saving language fails', () => {
    const f = load();
    const select: HTMLSelectElement = f.nativeElement.querySelector('select');
    select.value = 'ms';
    select.dispatchEvent(new Event('change'));
    TestBed.inject(HttpTestingController)
      .expectOne('/api/preferences/language')
      .flush({}, { status: 503, statusText: 'Unavailable' });
    f.detectChanges();
    expect(select.value).toBe('en');
    expect(TestBed.inject(I18n).language()).toBe('en');
    expect(f.nativeElement.textContent).toContain('Could not save your language');
  });

  it('loads and updates allow_negative_balances for Super Admin only', () => {
    const auth = TestBed.inject(AuthService);
    auth.user.set({
      id: 1,
      name: 'Super Admin',
      email: 'admin@example.com',
      status: 'active',
      role: { id: 1, name: 'Super Admin' },
      sector: null,
    });

    const f = TestBed.createComponent(Settings);
    const httpMock = TestBed.inject(HttpTestingController);
    httpMock
      .expectOne('/api/notification-preferences')
      .flush({ email: true, push: false, email_available: false, push_available: true });
    httpMock
      .expectOne('/api/settings/financial')
      .flush({ allow_negative_balances: false, enable_expenditure: true });
    f.detectChanges();

    expect(f.nativeElement.textContent).toContain('Allow negative balances and adjustments');
    expect(f.nativeElement.textContent).toContain('Enable expenditure module');

    f.componentInstance.toggleNegativeBalances(true);
    const putReq = httpMock.expectOne('/api/settings/financial');
    expect(putReq.request.method).toBe('PUT');
    expect(putReq.request.body).toEqual({ allow_negative_balances: true });
    putReq.flush({
      message: 'Financial system settings updated.',
      allow_negative_balances: true,
      enable_expenditure: true,
    });
    f.detectChanges();

    expect(auth.allowNegativeBalances()).toBe(true);

    f.componentInstance.toggleFinancialSetting('enable_expenditure', false);
    const putExpReq = httpMock.expectOne('/api/settings/financial');
    expect(putExpReq.request.method).toBe('PUT');
    expect(putExpReq.request.body).toEqual({ enable_expenditure: false });
    putExpReq.flush({
      message: 'Financial system settings updated.',
      allow_negative_balances: true,
      enable_expenditure: false,
    });
    f.detectChanges();

    expect(auth.expenditureEnabled()).toBe(false);
    expect(auth.canVisit('/expenditures')).toBe(false);
  });
});
