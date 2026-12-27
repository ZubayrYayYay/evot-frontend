import { I18n } from '../i18n/i18n';
import { APP_RUNTIME } from './runtime';
import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { finalize, Observable, of, shareReplay, switchMap, tap } from 'rxjs';

export interface SessionUser {
  id: number;
  name: string;
  email: string;
  status: string;
  role: { id: number; name: string };
  permissions?: string[];
  preferred_locale?: string;
  avatar_url?: string | null;
  sector: { id: number; name: string } | null;
}

export interface SessionSettings {
  allow_negative_balances?: boolean;
  enable_expenditure?: boolean;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private i18n = inject(I18n);
  readonly allowNegativeBalances = signal(false);
  readonly expenditureEnabled = signal(true);

  private acceptUser(user: SessionUser, settings?: SessionSettings) {
    this.user.set(user);
    if (user.preferred_locale) this.i18n.use(user.preferred_locale);
    if (settings && typeof settings.allow_negative_balances === 'boolean') {
      this.allowNegativeBalances.set(settings.allow_negative_balances);
    }
    if (settings && typeof settings.enable_expenditure === 'boolean') {
      this.expenditureEnabled.set(settings.enable_expenditure);
    }
  }
  private http = inject(HttpClient);
  readonly runtime = inject(APP_RUNTIME);
  readonly user = signal<SessionUser | null>(null);
  private sessionRequest?: Observable<{ user: SessionUser }>;

  constructor() {
    // Retire tokens cached by the earlier browser prototype.
    localStorage.removeItem('auth_token');
    localStorage.removeItem('user_profile');
  }

  getSectors(): Observable<any[]> {
    return this.http.get<any[]>('/api/auth/sectors');
  }

  register(payload: unknown): Observable<{ message: string }> {
    return (
      this.runtime.native ? of<unknown>(null) : this.http.get<unknown>('/sanctum/csrf-cookie')
    ).pipe(switchMap(() => this.http.post<{ message: string }>('/api/auth/register', payload)));
  }

  passwordRequest(action: 'forgot-password' | 'reset-password', payload: unknown) {
    return (
      this.runtime.native ? of<unknown>(null) : this.http.get<unknown>('/sanctum/csrf-cookie')
    ).pipe(switchMap(() => this.http.post<{ message: string }>('/api/auth/' + action, payload)));
  }

  login(credentials: { email: string; password: string; remember?: boolean }) {
    const payload = {
      email: credentials.email,
      password: credentials.password,
      remember: Boolean(credentials.remember),
    };
    if (this.runtime.native)
      return this.http
        .post<{ user: SessionUser; access_token: string; settings?: SessionSettings }>(
          '/api/auth/login',
          payload,
        )
        .pipe(
          tap(({ user, access_token, settings }) => {
            if (this.runtime.setToken) this.runtime.setToken(access_token, payload.remember);
            else this.runtime.token = access_token;
            this.acceptUser(user, settings);
          }),
        );
    return this.http.get('/sanctum/csrf-cookie').pipe(
      switchMap(() =>
        this.http.post<{ user: SessionUser; settings?: SessionSettings }>(
          '/api/auth/session',
          payload,
        ),
      ),
      tap(({ user, settings }) => this.acceptUser(user, settings)),
    );
  }

  refreshUser() {
    if (this.sessionRequest) return this.sessionRequest;
    this.sessionRequest = this.http.get<{ user: SessionUser; settings?: SessionSettings }>('/api/auth/me').pipe(
      tap({ next: ({ user, settings }) => this.acceptUser(user, settings), error: () => this.user.set(null) }),
      finalize(() => (this.sessionRequest = undefined)),
      shareReplay({ bufferSize: 1, refCount: true }),
    );
    return this.sessionRequest;
  }

  isSuperAdmin(): boolean {
    return this.user()?.role?.name === 'Super Admin';
  }

  setAllowNegativeBalances(value: boolean): void {
    this.allowNegativeBalances.set(value);
  }

  setExpenditureEnabled(value: boolean): void {
    this.expenditureEnabled.set(value);
  }

  ensureSession() {
    const user = this.user();
    return user ? of({ user }) : this.refreshUser();
  }

  logout() {
    return this.http.post<void>('/api/auth/logout', {}).pipe(
      tap(() => {
        this.user.set(null);
        if (this.runtime.setToken) this.runtime.setToken(null);
        else this.runtime.token = null;
        void this.runtime.disablePush?.().catch(() => {});
      }),
    );
  }

  hasPermission(permissionName: string): boolean {
    const user = this.user();
    return (
      !!user &&
      user.status === 'active' &&
      (user.role?.name === 'Super Admin' || !!user.permissions?.includes(permissionName))
    );
  }
  canVisit(url: string): boolean {
    const path = url.split('?')[0];
    const map: Record<string, string> = {
      reports: 'view_financial_report',
      'activity-log': 'view_activity_log',
      dashboard: 'view_dashboard',
      home: 'view_dashboard',
      'financial-years': 'view_financial_year',
      'master-fund': 'view_master_fund',
      vot: 'view_vot_allocation',
      'vot-allocation': 'view_vot_allocation',
      sector: 'view_sector_allocation',
      'sector-allocation': 'view_sector_allocation',
      'fund-application': 'view_fund_application',
      expenditures: 'view_expenditure',
      'sector-management': 'view_sector_management',
      'user-management': 'view_user_management',
      'role-management': 'view_role_management',
      'add-user': 'create_user_management',
      'edit-user': 'update_user_management',
      'add-role': 'create_role_management',
      'edit-role': 'update_role_management',
    };
    const parts = path.split('/').filter(Boolean);
    const edit = parts.find((p) => ['add-user', 'edit-user', 'add-role', 'edit-role'].includes(p));
    const key = edit ?? parts.at(-1) ?? '';
    if (key === 'expenditures' && !this.expenditureEnabled()) return false;
    if (map[key]) return this.hasPermission(map[key]);
    if (key === 'allocation')
      return (
        this.hasPermission('view_vot_allocation') || this.hasPermission('view_sector_allocation')
      );
    return ['profile', 'settings', 'notification', 'others', 'mobile', 'access-denied'].includes(
      key,
    );
  }
  landing(mobile = false): string {
    const choices = mobile
      ? [
          '/mobile/home',
          '/mobile/fund-application',
          '/mobile/others/expenditures',
          '/mobile/vot-allocation',
          '/mobile/sector-allocation',
          '/mobile/others/reports',
          '/mobile/others/profile',
        ]
      : [
          '/dashboard',
          '/fund-application',
          '/expenditures',
          '/master-fund',
          '/user-management',
          '/sector-management',
          '/role-management',
          '/reports',
          '/profile',
        ];
    return choices.find((path) => this.canVisit(path)) ?? '/profile';
  }

  isLoggedIn(): boolean {
    return this.user() !== null;
  }
}
