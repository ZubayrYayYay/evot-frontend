import { I18N_IMPORTS } from '../../../shared/i18n/i18n';
import { APP_RUNTIME } from '../../../shared/services/runtime';
import { Component, inject, OnInit, ChangeDetectorRef } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../shared/services/auth.service';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [...I18N_IMPORTS, CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './login.html',
  styleUrl: '../../auth-form.css',
})
export class Login implements OnInit {
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private cd = inject(ChangeDetectorRef);

  readonly runtime = inject(APP_RUNTIME);
  passwordVisible = false;
  serverError = '';
  saveServer(value: string) {
    try {
      this.runtime.setApiUrl?.(value);
      this.serverError = '';
    } catch (e: any) {
      this.serverError = e.message;
    }
  }
  loginForm!: FormGroup;
  errorMessage: string | null = null;
  submitting = false;

  ngOnInit(): void {
    this.loginForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required]],
      remember: [false],
    });
  }

  onSubmit(): void {
    this.loginForm.markAllAsTouched();
    if (this.loginForm.invalid || this.submitting) return;

    this.submitting = true;
    this.errorMessage = null;

    this.authService.login(this.loginForm.value).subscribe({
      next: () => {
        const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
        if (
          returnUrl?.startsWith('/') &&
          !returnUrl.startsWith('//') &&
          !returnUrl.startsWith('/login')
        ) {
          this.router.navigateByUrl(returnUrl);
          return;
        }
        // Redirect based on screen width
        const isMobile =
          typeof window !== 'undefined' &&
          (window.innerWidth < 1024 || this.authService.runtime.native);
        if (isMobile) {
          this.router.navigateByUrl(this.authService.landing(true));
        } else {
          this.router.navigateByUrl(this.authService.landing());
        }
      },
      error: (err) => {
        this.errorMessage =
          err.error?.message || err.error?.error || 'Authentication server connection failed.';
        this.submitting = false;
        this.cd.detectChanges();
      },
    });
  }
}
