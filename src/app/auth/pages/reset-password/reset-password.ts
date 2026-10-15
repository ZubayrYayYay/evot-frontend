import { I18N_IMPORTS } from '../../../shared/i18n/i18n';
import { AuthService } from '../../../shared/services/auth.service';
import { Component, inject, signal } from '@angular/core';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { passwordPolicy, PASSWORD_HELP } from '../../../shared/services/password-policy';
@Component({
  selector: 'app-reset-password',
  imports: [...I18N_IMPORTS, ReactiveFormsModule, RouterLink],
  templateUrl: './reset-password.html',
  styleUrl: '../../auth-form.css',
})
export class ResetPassword {
  private auth = inject(AuthService);
  private route = inject(ActivatedRoute);
  private fb = inject(FormBuilder);
  readonly token = this.route.snapshot.queryParamMap.get('token') || '';
  readonly email = this.route.snapshot.queryParamMap.get('email') || '';
  readonly passwordHelp = PASSWORD_HELP;
  passwordVisible = false;
  busy = signal(false);
  success = signal(false);
  error = signal('');
  form = this.fb.nonNullable.group({
    password: ['', [Validators.required, passwordPolicy]],
    password_confirmation: ['', Validators.required],
  });
  submit() {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.busy() || !this.token || !this.email) return;
    const values = this.form.getRawValue();
    if (values.password !== values.password_confirmation) {
      this.error.set('The passwords do not match.');
      return;
    }
    this.busy.set(true);
    this.error.set('');
    this.auth
      .passwordRequest('reset-password', { ...values, email: this.email, token: this.token })
      .subscribe({
        next: () => {
          this.busy.set(false);
          this.success.set(true);
          this.form.reset();
          history.replaceState(null, '', location.pathname);
        },
        error: (e) => {
          this.busy.set(false);
          this.error.set(
            Object.values(e.error?.errors || {})
              .flat()
              .join(' ') || 'Could not reset your password. Request a new link or try again.',
          );
        },
      });
  }
}
