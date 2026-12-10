import { I18n } from '../i18n/i18n';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { AuthService } from './auth.service';

const user = {
  id: 1,
  name: 'Finance',
  email: 'finance@example.test',
  status: 'active',
  role: { id: 1, name: 'Super Admin' },
  sector: null,
};

describe('AuthService', () => {
  let service: AuthService;
  let http: HttpTestingController;
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  it('initializes CSRF before login and keeps identity only in memory', () => {
    service.login({ email: user.email, password: 'example-password' }).subscribe();
    http.expectOne('/sanctum/csrf-cookie').flush(null);
    const login = http.expectOne('/api/auth/session');
    expect(login.request.headers.has('Authorization')).toBe(false);
    login.flush({ user });
    expect(service.user()).toEqual(user);
    expect(localStorage.getItem('auth_token')).toBeNull();
    expect(localStorage.getItem('user_profile')).toBeNull();
  });

  it('clears identity only after server logout succeeds', () => {
    service.user.set(user);
    service.logout().subscribe();
    expect(service.isLoggedIn()).toBe(true);
    http.expectOne('/api/auth/logout').flush(null);
    expect(service.user()).toBeNull();
  });

  it('keeps the session visible when logout fails so the user can retry', () => {
    service.user.set(user);
    service.logout().subscribe({ error: () => {} });
    http.expectOne('/api/auth/logout').flush(null, { status: 503, statusText: 'Unavailable' });
    expect(service.user()).toEqual(user);
  });

  it('clears stale identity when the session is refused', () => {
    service.user.set(user);
    service.refreshUser().subscribe({ error: () => {} });
    http.expectOne('/api/auth/me').flush(null, { status: 403, statusText: 'Forbidden' });
    expect(service.user()).toBeNull();
  });
  it('reuses a verified session without a network request on page changes', () => {
    service.user.set(user);
    service.ensureSession().subscribe((result) => expect(result.user).toEqual(user));
    service.ensureSession().subscribe();
    http.expectNone('/api/auth/me');
  });

  it('shares the first session request between simultaneous navigations', () => {
    service.ensureSession().subscribe();
    service.ensureSession().subscribe();
    const request = http.expectOne('/api/auth/me');
    request.flush({ user });
    expect(service.user()).toEqual(user);
  });

  it('uses individual permissions and denies unknown pages for restricted roles', () => {
    service.user.set({
      ...user,
      role: { id: 2, name: 'Viewer' },
      permissions: ['view_sector_management'],
    });
    expect(service.hasPermission('view_sector_management')).toBe(true);
    expect(service.hasPermission('delete_sector_management')).toBe(false);
    expect(service.canVisit('/sector-management')).toBe(true);
    expect(service.canVisit('/expenditures')).toBe(false);
    expect(service.canVisit('/user-management/edit-user/12')).toBe(false);
    expect(service.canVisit('/profile')).toBe(true);
    expect(service.landing()).toBe('/sector-management');
  });
  it('allows visiting expenditure routes only with view_expenditure permission', () => {
    service.user.set({
      ...user,
      role: { id: 2, name: 'Finance' },
      permissions: ['view_expenditure'],
    });
    expect(service.canVisit('/expenditures')).toBe(true);
    expect(service.canVisit('/mobile/others/expenditures')).toBe(true);
    expect(service.landing()).toBe('/expenditures');
  });
  it('restores the account language when the session is loaded', () => {
    service.refreshUser().subscribe();
    http.expectOne('/api/auth/me').flush({ user: { ...user, preferred_locale: 'ms' } });
    expect(TestBed.inject(I18n).language()).toBe('ms');
    TestBed.inject(I18n).use('en');
    localStorage.removeItem('evot-language');
  });
  it('requires the activity-log permission except for Super Admin', () => {
    service.user.set({ ...user, role: { id: 2, name: 'Reviewer' }, permissions: [] });
    expect(service.canVisit('/activity-log')).toBe(false);
    service.user.set({
      ...user,
      role: { id: 2, name: 'Reviewer' },
      permissions: ['view_activity_log'],
    });
    expect(service.canVisit('/mobile/others/activity-log')).toBe(true);
    service.user.set(user);
    expect(service.canVisit('/activity-log')).toBe(true);
  });
});
