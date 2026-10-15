import { I18N_IMPORTS, I18n } from '../../../shared/i18n/i18n';
import { passwordPolicy } from '../../../shared/services/password-policy';
import { Component, DestroyRef, ElementRef, ViewChild, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuthService } from '../../../shared/services/auth.service';
import { Router, RouterLink } from '@angular/router';
import { Avatar } from '../../../shared/components/avatar/avatar';
import { budgetError } from '../../../shared/budget-ui';
@Component({
  selector: 'app-profile',
  imports: [...I18N_IMPORTS, ReactiveFormsModule, Avatar, RouterLink],
  templateUrl: './profile.html',
  styleUrls: ['../../../shared/components/budget-workspace.css', './profile.css'],
})
export class Profile {
  private i18n = inject(I18n);
  permissionLabel(code: string): string {
    const [action, ...parts] = code.split('_');
    const modules: Record<string, string> = {
      activity_log: 'Activity log',
      dashboard: 'Dashboard',
      expenditure: 'Expenditure register',
      financial_report: 'Financial reports',
      master_fund: 'Master funds',
      vot_allocation: 'VOT allocations',
      sector_allocation: 'Department allocations',
      fund_application: 'Fund applications',
      sector_management: 'Departments',
      user_management: 'User accounts',
      role_management: 'Roles and permissions',
    };
    return `${this.i18n.t(action.charAt(0).toUpperCase() + action.slice(1))} · ${this.i18n.t(modules[parts.join('_')] ?? parts.join(' '))}`;
  }

  readonly auth = inject(AuthService);
  readonly router = inject(Router);
  private http = inject(HttpClient);
  private fb = inject(FormBuilder);
  private destroyRef = inject(DestroyRef);
  @ViewChild('photoInput') photoInput?: ElementRef<HTMLInputElement>;
  readonly loading = signal(true);
  readonly loadError = signal('');
  readonly infoError = signal('');
  readonly infoSuccess = signal('');
  readonly passwordError = signal('');
  readonly passwordSuccess = signal('');
  readonly photoError = signal('');
  readonly photoSuccess = signal('');
  readonly savingInfo = signal(false);
  readonly savingPassword = signal(false);
  readonly savingPhoto = signal(false);
  readonly file = signal<File | null>(null);
  readonly preview = signal<string | null>(null);
  readonly infoForm = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(255)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(255)]],
  });
  readonly passwordForm = this.fb.nonNullable.group({
    current_password: ['', Validators.required],
    password: ['', [Validators.required, passwordPolicy]],
    password_confirmation: ['', Validators.required],
  });
  constructor() {
    this.destroyRef.onDestroy(() => {
      const url = this.preview();
      if (url) URL.revokeObjectURL(url);
    });
  }
  ngOnInit() {
    this.load();
  }
  load() {
    this.loading.set(true);
    this.loadError.set('');
    this.http
      .get<any>('/api/profile')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.auth.user.set(res.user);
          this.infoForm.reset({ name: res.user.name, email: res.user.email });
          this.loading.set(false);
        },
        error: (e) => {
          this.loading.set(false);
          this.loadError.set(budgetError(e, 'Could not load your profile. Please try again.'));
        },
      });
  }
  saveInfo() {
    this.infoForm.markAllAsTouched();
    if (this.infoForm.invalid || this.savingInfo()) return;
    const v = this.infoForm.getRawValue();
    if (!v.name.trim()) {
      this.infoError.set('Enter your name.');
      return;
    }
    this.savingInfo.set(true);
    this.infoError.set('');
    this.infoSuccess.set('');
    this.http
      .put<any>('/api/profile', { name: v.name.trim(), email: v.email.trim() })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.auth.user.set(res.user);
          this.savingInfo.set(false);
          this.infoSuccess.set('Profile details saved.');
        },
        error: (e) => {
          this.savingInfo.set(false);
          this.infoError.set(budgetError(e, 'Could not save your profile.'));
        },
      });
  }
  savePassword() {
    this.passwordForm.markAllAsTouched();
    if (this.passwordForm.invalid || this.savingPassword()) return;
    const v = this.passwordForm.getRawValue();
    if (v.password !== v.password_confirmation) {
      this.passwordError.set('The new passwords do not match.');
      return;
    }
    this.savingPassword.set(true);
    this.passwordError.set('');
    this.passwordSuccess.set('');
    this.http
      .put('/api/profile/password', v)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.savingPassword.set(false);
          this.passwordForm.reset();
          this.passwordSuccess.set('Password updated.');
        },
        error: (e) => {
          this.savingPassword.set(false);
          this.passwordError.set(budgetError(e, 'Could not change your password.'));
        },
      });
  }
  choosePhoto(event: Event) {
    if (this.savingPhoto()) return;
    this.clearPhoto();
    this.photoError.set('');
    this.photoSuccess.set('');
    const input = event.target as HTMLInputElement;
    const photo = input.files?.[0];
    if (!photo) return;
    if (
      !['image/jpeg', 'image/png', 'image/webp'].includes(photo.type) ||
      photo.size > 2 * 1024 * 1024
    ) {
      this.photoError.set('Choose a JPEG, PNG or WebP image no larger than 2 MB.');
      input.value = '';
      return;
    }
    this.file.set(photo);
    this.preview.set(URL.createObjectURL(photo));
  }
  clearPhoto() {
    const url = this.preview();
    if (url) URL.revokeObjectURL(url);
    this.preview.set(null);
    this.file.set(null);
  }
  cancelPhoto() {
    this.clearPhoto();
    if (this.photoInput) this.photoInput.nativeElement.value = '';
  }
  savePhoto() {
    const file = this.file();
    if (!file || this.savingPhoto()) return;
    const body = new FormData();
    body.append('avatar', file);
    this.photoRequest(this.http.post<any>('/api/profile/avatar', body), 'Profile photo updated.');
  }
  removePhoto() {
    if (this.savingPhoto()) return;
    this.photoRequest(this.http.delete<any>('/api/profile/avatar'), 'Profile photo removed.');
  }
  private photoRequest(request: import('rxjs').Observable<any>, message: string) {
    this.savingPhoto.set(true);
    this.photoError.set('');
    this.photoSuccess.set('');
    request.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (res) => {
        this.auth.user.set(res.user);
        this.savingPhoto.set(false);
        this.cancelPhoto();
        this.photoSuccess.set(message);
      },
      error: (e) => {
        this.savingPhoto.set(false);
        this.photoError.set(budgetError(e, 'Could not update your photo. Please try again.'));
      },
    });
  }
}
