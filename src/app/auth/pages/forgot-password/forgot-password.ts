import { I18N_IMPORTS } from '../../../shared/i18n/i18n';
import { AuthService } from '../../../shared/services/auth.service';
import { Component, inject, signal } from '@angular/core';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
@Component({
  selector: 'app-forgot-password',
  imports: [...I18N_IMPORTS, ReactiveFormsModule, RouterLink],
  templateUrl: './forgot-password.html',
  styleUrl: '../../auth-form.css',
})
export class ForgotPassword {
  private auth = inject(AuthService);
  private fb = inject(FormBuilder);
  form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email, Validators.maxLength(255)]],
  });
  busy = signal(false);
  message = signal('');
  error = signal('');
  submit() {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    this.message.set('');
    this.auth.passwordRequest('forgot-password', this.form.getRawValue()).subscribe({
      next: (r) => {
        this.busy.set(false);
        this.message.set(r.message);
      },
      error: (e) => {
        this.busy.set(false);
        this.error.set(
          e.status === 429
            ? 'Too many requests. Wait a minute and try again.'
            : 'Could not send the reset request. Please try again.',
        );
      },
    });
  }
}
