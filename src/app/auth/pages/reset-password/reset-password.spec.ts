import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { ResetPassword } from './reset-password';
describe('Reset password', () => {
  beforeEach(() =>
    TestBed.configureTestingModule({
      imports: [ResetPassword],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              queryParamMap: convertToParamMap({ token: 'test-token', email: 'test@example.test' }),
            },
          },
        },
      ],
    }),
  );
  it('enforces policy and confirmation before sending the token', () => {
    const c = TestBed.createComponent(ResetPassword).componentInstance;
    const http = TestBed.inject(HttpTestingController);
    c.form.setValue({ password: 'weak', password_confirmation: 'weak' });
    c.submit();
    http.expectNone('/api/auth/reset-password');
    c.form.setValue({ password: 'Newpass!', password_confirmation: 'Otherpass!' });
    c.submit();
    expect(c.error()).toContain('do not match');
    http.expectNone('/api/auth/reset-password');
    c.form.setValue({ password: 'Newpass!', password_confirmation: 'Newpass!' });
    c.submit();
    http.expectOne('/sanctum/csrf-cookie').flush({});
    const req = http.expectOne('/api/auth/reset-password');
    expect(req.request.body.token).toBe('test-token');
    req.flush(
      { errors: { token: ['This reset link is invalid or expired.'] } },
      { status: 422, statusText: 'Invalid' },
    );
    expect(c.error()).toContain('expired');
    http.verify();
  });
});
