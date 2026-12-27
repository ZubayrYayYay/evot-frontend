import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { Login } from './login';
describe('Login', () => {
  it('allows existing passwords and makes one request while showing recoverable errors', () => {
    TestBed.configureTestingModule({
      imports: [Login],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    const fixture = TestBed.createComponent(Login),
      c = fixture.componentInstance;
    fixture.detectChanges();
    c.loginForm.setValue({ email: 'test@example.test', password: 'legacy', remember: true });
    expect(c.loginForm.valid).toBe(true);
    c.onSubmit();
    c.onSubmit();
    const http = TestBed.inject(HttpTestingController);
    http.expectOne('/sanctum/csrf-cookie').flush(null);
    const loginReq = http.expectOne('/api/auth/session');
    expect(loginReq.request.body).toEqual({
      email: 'test@example.test',
      password: 'legacy',
      remember: true,
    });
    loginReq.flush(
      { message: 'Check your email and password.' },
      { status: 401, statusText: 'Unauthorized' },
    );
    fixture.detectChanges();
    expect(c.submitting).toBe(false);
    expect(fixture.nativeElement.textContent).toContain('Check your email and password.');
    expect(fixture.nativeElement.querySelector('a[href="/forgot-password"]')).toBeTruthy();
    http.verify();
  });
});
