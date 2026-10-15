import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { Register } from './register';
describe('Registration', () => {
  it('validates the policy, confirms the password, and preserves entries after a failed save', () => {
    TestBed.configureTestingModule({
      imports: [Register],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    const fixture = TestBed.createComponent(Register),
      c = fixture.componentInstance;
    fixture.detectChanges();
    const http = TestBed.inject(HttpTestingController);
    http.expectOne('/api/auth/sectors').flush([{ id: 1, name: 'IT', shortform: 'IT' }]);
    c.registerForm.setValue({
      name: 'Test User',
      email: 'test@example.test',
      sector_id: '1',
      password: 'weakpass',
      confirm_password: 'weakpass',
    });
    c.onSubmit();
    http.expectNone('/sanctum/csrf-cookie');
    expect(c.registerForm.invalid).toBe(true);
    c.registerForm.patchValue({ password: 'Abcdefg!', confirm_password: 'Abcdefg!' });
    c.onSubmit();
    c.onSubmit();
    http.expectOne('/sanctum/csrf-cookie').flush(null);
    const request = http.expectOne('/api/auth/register');
    expect(request.request.body.password_confirmation).toBe('Abcdefg!');
    request.flush(
      { errors: { email: ['This email is already registered.'] } },
      { status: 422, statusText: 'Invalid' },
    );
    fixture.detectChanges();
    expect(c.submitting).toBe(false);
    expect(c.registerForm.value.name).toBe('Test User');
    expect(fixture.nativeElement.textContent).toContain('This email is already registered.');
    http.verify();
  });
});
