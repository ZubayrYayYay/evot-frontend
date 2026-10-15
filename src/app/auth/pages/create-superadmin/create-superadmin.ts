import { I18N_IMPORTS } from '../../../shared/i18n/i18n';
import { passwordPolicy } from '../../../shared/services/password-policy';
import { Component, inject, OnInit, signal } from '@angular/core';
import { SuperadminService } from '../../../shared/services/superadmin.service';
import { AbstractControl, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

@Component({
  selector: 'app-create-superadmin',
  imports: [...I18N_IMPORTS, ReactiveFormsModule, RouterLink],
  templateUrl: './create-superadmin.html',
  styleUrl: './create-superadmin.css',
})
export class CreateSuperadmin implements OnInit {
  private setup = inject(SuperadminService);
  private router = inject(Router);
  private fb = inject(FormBuilder);
  readonly checking = signal(true);
  readonly available = signal(false);
  readonly submitting = signal(false);
  readonly created = signal(false);
  readonly errorMessage = signal('');
  readonly profileForm = this.fb.nonNullable.group(
    {
      firstName: ['', [Validators.required, Validators.maxLength(100)]],
      lastName: ['', [Validators.required, Validators.maxLength(100)]],
      email: ['', [Validators.required, Validators.email, Validators.maxLength(255)]],
      password: ['', [Validators.required, passwordPolicy, Validators.maxLength(255)]],
      confirmPassword: ['', Validators.required],
    },
    {
      validators: (form: AbstractControl) =>
        form.get('password')?.value === form.get('confirmPassword')?.value
          ? null
          : { mismatch: true },
    },
  );

  ngOnInit(): void {
    this.checkAvailability();
  }

  checkAvailability(): void {
    this.checking.set(true);
    this.available.set(false);
    this.errorMessage.set('');
    this.setup.checkSuperAdmin().subscribe({
      next: ({ exists }) => {
        this.checking.set(false);
        if (exists) {
          this.router.navigate(['/login'], { replaceUrl: true });
        } else {
          this.available.set(true);
        }
      },
      error: () => {
        this.checking.set(false);
        this.errorMessage.set(
          'Unable to check setup status. Check your backend connection and try again.',
        );
      },
    });
  }

  onSubmit(): void {
    this.profileForm.markAllAsTouched();
    if (this.profileForm.invalid || !this.available() || this.submitting() || this.created())
      return;
    this.submitting.set(true);
    this.errorMessage.set('');
    const form = this.profileForm.getRawValue();
    this.setup
      .createSuperAdmin({
        name: `${form.firstName.trim()} ${form.lastName.trim()}`.trim(),
        email: form.email.trim(),
        password: form.password,
        password_confirmation: form.confirmPassword,
      })
      .subscribe({
        next: () => {
          this.submitting.set(false);
          this.available.set(false);
          this.created.set(true);
          this.profileForm.reset();
        },
        error: (error) => {
          this.submitting.set(false);
          if (error.status === 409) this.available.set(false);
          const errors = error.error?.errors as Record<string, string[]> | undefined;
          this.errorMessage.set(
            errors
              ? Object.values(errors).flat().join(' ')
              : error.error?.message ||
                  'Unable to create the account. Check your connection and try again.',
          );
        },
      });
  }
}
