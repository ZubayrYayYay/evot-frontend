import { I18N_IMPORTS } from '../../../shared/i18n/i18n';
import { passwordPolicy, PASSWORD_HELP } from '../../../shared/services/password-policy';
import { Component, inject, OnInit, ChangeDetectorRef } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../../shared/services/auth.service';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [...I18N_IMPORTS, CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './register.html',
  styleUrl: '../../auth-form.css',
})
export class Register implements OnInit {
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private cd = inject(ChangeDetectorRef);

  registerForm!: FormGroup;
  sectorsList: any[] = [];
  successMessage: string | null = null;
  errorMessage: string | null = null;
  submitting = false;
  passwordVisible = false;
  passwordHelp = PASSWORD_HELP;
  sectorsError = '';

  ngOnInit(): void {
    this.registerForm = this.fb.group(
      {
        name: ['', [Validators.required, Validators.minLength(3)]],
        email: ['', [Validators.required, Validators.email]],
        sector_id: ['', Validators.required],
        password: ['', [Validators.required, passwordPolicy]],
        confirm_password: ['', Validators.required],
      },
      { validators: this.passwordMatchValidator },
    );

    this.loadSectors();
  }

  // Custom validator to ensure passwords match perfectly
  passwordMatchValidator(control: AbstractControl): { [key: string]: boolean } | null {
    const password = control.get('password');
    const confirmPassword = control.get('confirm_password');
    if (password && confirmPassword && password.value !== confirmPassword.value) {
      return { passwordMismatch: true };
    }
    return null;
  }

  loadSectors(): void {
    this.sectorsError = '';
    this.authService.getSectors().subscribe({
      next: (data) => {
        this.sectorsList = data;
        this.cd.detectChanges();
      },
      error: () => {
        this.sectorsError = 'Could not load departments.';
        this.cd.detectChanges();
      },
    });
  }

  onSubmit(): void {
    this.registerForm.markAllAsTouched();
    if (this.registerForm.invalid || this.submitting) return;

    this.submitting = true;
    this.errorMessage = null;
    this.successMessage = null;

    this.authService
      .register({
        ...this.registerForm.value,
        password_confirmation: this.registerForm.value.confirm_password,
      })
      .subscribe({
        next: (res) => {
          this.successMessage = res.message;
          this.registerForm.reset();
          this.submitting = false;
          this.cd.detectChanges();
        },
        error: (err) => {
          this.errorMessage =
            Object.values(err.error?.errors || {})
              .flat()
              .join(' ') ||
            err.error?.message ||
            err.error?.error ||
            'Could not register. Please try again.';
          this.submitting = false;
          this.cd.detectChanges();
        },
      });
  }
}
