import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { ForgotPassword } from './forgot-password';
describe('Forgot password', () => {
  it('submits an email once and displays the generic response', () => {
    TestBed.configureTestingModule({
      imports: [ForgotPassword],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    const f = TestBed.createComponent(ForgotPassword);
    const c = f.componentInstance;
    c.form.setValue({ email: 'test@example.test' });
    c.submit();
    c.submit();
    const http = TestBed.inject(HttpTestingController);
    http.expectOne('/sanctum/csrf-cookie').flush({});
    http
      .expectOne('/api/auth/forgot-password')
      .flush({ message: 'If an account uses this email, a reset link will be sent.' });
    f.detectChanges();
    expect(f.nativeElement.textContent).toContain('If an account');
    expect(c.busy()).toBe(false);
    http.verify();
  });
});
