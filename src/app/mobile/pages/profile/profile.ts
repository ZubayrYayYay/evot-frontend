import { AuthService } from '../../../shared/services/auth.service';
import { Component, inject, OnInit, ChangeDetectorRef } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { ProfileService } from '../../../shared/services/profile.service';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './profile.html',
  styleUrl: './profile.css',
})
export class Profile implements OnInit {
  private profileService = inject(ProfileService);
  private auth = inject(AuthService);
  private fb = inject(FormBuilder);
  private cdr = inject(ChangeDetectorRef);

  userProfile: any = null;
  infoForm!: FormGroup;
  passwordForm!: FormGroup;

  userInitials = 'U';

  infoSuccess: string | null = null;
  infoError: string | null = null;
  passwordSuccess: string | null = null;
  passwordError: string | null = null;
  
  isPasswordModalOpen = false;
  isLoading = false;

  ngOnInit(): void {
    this.initForms();
    this.loadProfileData();
  }

  initForms(): void {
    this.infoForm = this.fb.group({
      name: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]]
    });

    this.passwordForm = this.fb.group({
      current_password: ['', Validators.required],
      password: ['', [Validators.required, Validators.minLength(8)]],
      password_confirmation: ['', Validators.required]
    }, { validators: this.passwordMatchValidator });
  }

  passwordMatchValidator(g: FormGroup) {
    return g.get('password')?.value === g.get('password_confirmation')?.value
      ? null : { mismatch: true };
  }

  loadProfileData(): void {
    this.profileService.getProfile().subscribe({
      next: (res) => {
        this.userProfile = {
          ...res.user,
          role_name: res.user?.role?.name,
          sector_name: res.user?.sector?.name
        };
        this.infoForm.patchValue({
          name: this.userProfile.name,
          email: this.userProfile.email
        });
        
        if (this.userProfile.name) {
          this.userInitials = this.userProfile.name
            .split(' ')
            .map((n: string) => n[0])
            .join('')
            .slice(0, 2)
            .toUpperCase();
        }

        this.auth.user.set(res.user);
        this.cdr.detectChanges();
      }
    });
  }

  onUpdateInfo(): void {
    if (this.infoForm.invalid) return;
    this.isLoading = true;
    this.infoError = null;
    this.infoSuccess = null;

    this.profileService.updateProfile(this.infoForm.value).subscribe({
      next: (res) => {
        this.infoSuccess = res.message;
        this.userProfile = res.user;
        this.auth.user.set(res.user);
        this.isLoading = false;
        this.cdr.detectChanges();
        setTimeout(() => {
          this.infoSuccess = null;
          this.cdr.detectChanges();
        }, 3000);
      },
      error: (err) => {
        this.infoError = err.error?.message || 'Gagal mengemaskini profil.';
        this.isLoading = false;
        this.cdr.detectChanges();
      }
    });
  }

  onUpdatePassword(): void {
    if (this.passwordForm.invalid) return;
    this.isLoading = true;
    this.passwordError = null;
    this.passwordSuccess = null;

    this.profileService.updatePassword(this.passwordForm.value).subscribe({
      next: (res) => {
        this.passwordSuccess = res.message;
        this.passwordForm.reset();
        this.isLoading = false;
        this.isPasswordModalOpen = false;
        this.cdr.detectChanges();
        setTimeout(() => {
          this.passwordSuccess = null;
          this.cdr.detectChanges();
        }, 3000);
      },
      error: (err) => {
        this.passwordError = err.error?.error || 'Gagal menukar kata laluan.';
        this.isLoading = false;
        this.cdr.detectChanges();
      }
    });
  }
}
