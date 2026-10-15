import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { provideRouter, Router } from '@angular/router';
import { sessionInterceptor } from './session.interceptor';
import { AuthService } from '../services/auth.service';

describe('sessionInterceptor', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient(withInterceptors([sessionInterceptor])), provideHttpClientTesting()] });
    TestBed.inject(AuthService).user.set({ id: 1, name: 'Test', email: 'test@example.test', status: 'active', role: { id: 1, name: 'Super Admin' }, sector: null });
  });
  it.each([[401, {}], [403, { code: 'ACCOUNT_INACTIVE' }]])('clears rejected sessions (%s) even when navigation uses memory', (status, body) => {
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    TestBed.inject(HttpClient).get('/api/master-funds').subscribe({ error: () => {} });
    const http = TestBed.inject(HttpTestingController);
    http.expectOne('/api/master-funds').flush(body, { status, statusText: 'Denied' });
    expect(TestBed.inject(AuthService).user()).toBeNull();
    expect(navigate).toHaveBeenCalled();
    http.verify();
  });
  it('does not log out an active user for a role-based access denial', () => {
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    TestBed.inject(HttpClient).get('/api/dashboard').subscribe({ error: () => {} });
    TestBed.inject(HttpTestingController).expectOne('/api/dashboard').flush({}, { status: 403, statusText: 'Forbidden' });
    expect(TestBed.inject(AuthService).user()).not.toBeNull();
    expect(navigate).not.toHaveBeenCalled();
  });
});
