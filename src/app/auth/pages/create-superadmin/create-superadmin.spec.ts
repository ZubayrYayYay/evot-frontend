import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of, Subject, throwError } from 'rxjs';
import { CreateSuperadmin } from './create-superadmin';
import { SuperadminService } from '../../../shared/services/superadmin.service';

const form = { firstName: 'Test', lastName: 'Admin', email: 'admin@example.test', password: 'Test-only-password!', confirmPassword: 'Test-only-password!' };

describe('CreateSuperadmin', () => {
  const setup = { checkSuperAdmin: vi.fn(), createSuperAdmin: vi.fn() };
  beforeEach(() => {
    vi.resetAllMocks();
    setup.checkSuperAdmin.mockReturnValue(of({ exists: false }));
    TestBed.configureTestingModule({ imports: [CreateSuperadmin], providers: [provideRouter([]), { provide: SuperadminService, useValue: setup }] });
  });

  it('opens setup on a fresh installation and renders the form', () => {
    const fixture = TestBed.createComponent(CreateSuperadmin);
    fixture.detectChanges();
    expect(fixture.componentInstance.available()).toBe(true);
    expect(fixture.nativeElement.querySelector('form')).not.toBeNull();
  });

  it('redirects to login when an administrator exists', () => {
    setup.checkSuperAdmin.mockReturnValue(of({ exists: true }));
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const fixture = TestBed.createComponent(CreateSuperadmin);
    fixture.detectChanges();
    expect(navigate).toHaveBeenCalledWith(['/login'], { replaceUrl: true });
    expect(fixture.componentInstance.available()).toBe(false);
  });

  it('does not enable setup after a failed status request and supports retry', () => {
    setup.checkSuperAdmin.mockReturnValueOnce(throwError(() => ({ status: 503 })));
    const fixture = TestBed.createComponent(CreateSuperadmin);
    fixture.detectChanges();
    expect(fixture.componentInstance.available()).toBe(false);
    expect(fixture.nativeElement.querySelector('[role="alert"]').textContent).toContain('Unable to check');
    fixture.componentInstance.profileForm.setValue(form);
    fixture.componentInstance.onSubmit();
    expect(setup.createSuperAdmin).not.toHaveBeenCalled();
    fixture.componentInstance.checkAvailability();
    expect(fixture.componentInstance.available()).toBe(true);
  });

  it('prevents mismatched passwords and duplicate submission and clears secrets after success', () => {
    const pending = new Subject<{ message: string }>();
    setup.createSuperAdmin.mockReturnValue(pending);
    const fixture = TestBed.createComponent(CreateSuperadmin);
    fixture.detectChanges();
    const component = fixture.componentInstance;
    component.profileForm.setValue({ ...form, confirmPassword: 'different-password' });
    component.onSubmit();
    expect(setup.createSuperAdmin).not.toHaveBeenCalled();
    component.profileForm.setValue(form);
    component.onSubmit();
    component.onSubmit();
    expect(setup.createSuperAdmin).toHaveBeenCalledTimes(1);
    expect(setup.createSuperAdmin).toHaveBeenCalledWith({ name: 'Test Admin', email: form.email, password: form.password, password_confirmation: form.confirmPassword });
    pending.next({ message: 'Created' });
    fixture.detectChanges();
    expect(component.created()).toBe(true);
    expect(component.profileForm.controls.password.value).toBe('');
    expect(fixture.nativeElement.textContent).toContain('Continue to login');
    expect(fixture.nativeElement.querySelector('form')).toBeNull();
  });

  it('closes a stale form when another request has already created the administrator', () => {
    setup.createSuperAdmin.mockReturnValue(throwError(() => ({ status: 409, error: { message: 'A Super Admin already exists.' } })));
    const fixture = TestBed.createComponent(CreateSuperadmin);
    fixture.detectChanges();
    fixture.componentInstance.profileForm.setValue(form);
    fixture.componentInstance.onSubmit();
    fixture.detectChanges();
    expect(fixture.componentInstance.available()).toBe(false);
    expect(fixture.nativeElement.textContent).toContain('already exists');
  });
});
