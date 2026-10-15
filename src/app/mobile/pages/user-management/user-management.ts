import { Component, inject, OnInit, ChangeDetectorRef } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, FormsModule, Validators } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { UserService } from '../../../shared/services/user.service';

@Component({
  selector: 'app-user-management',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule],
  templateUrl: './user-management.html',
  styleUrl: './user-management.css',
})
export class UserManagement implements OnInit {
  private userService = inject(UserService);
  private fb = inject(FormBuilder);
  private cdr = inject(ChangeDetectorRef);

  usersList: any[] = [];
  roles: any[] = [];
  sectors: any[] = [];
  userForm!: FormGroup;

  searchQuery = '';
  isLoading = false;
  successMessage: string | null = null;
  errorMessage: string | null = null;

  ngOnInit(): void {
    this.initForm();
    this.loadUsers();
    this.loadDependencies();
  }

  initForm(): void {
    this.userForm = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(3)]],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(8)]],
      role_id: ['', Validators.required],
      sector_id: ['', Validators.required],
      status: ['active', Validators.required]
    });
  }

  loadUsers(): void {
    this.isLoading = true;
    this.userService.getUsers(100).subscribe({
      next: (response) => {
        this.usersList = response.users || [];
        this.isLoading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error(err);
        this.isLoading = false;
        this.cdr.detectChanges();
      }
    });
  }

  loadDependencies(): void {
    this.userService.getLookupDependencies().subscribe({
      next: (res) => {
        this.roles = res.roles || [];
        this.sectors = res.sectors || [];
        this.cdr.detectChanges();
      }
    });
  }

  getFilteredUsers(): any[] {
    if (!this.searchQuery) return this.usersList;
    const q = this.searchQuery.toLowerCase();
    return this.usersList.filter(
      u =>
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.role && u.role.name.toLowerCase().includes(q))
    );
  }

  onSubmit(): void {
    if (this.userForm.invalid) return;

    this.isLoading = true;
    this.errorMessage = null;

    this.userService.createUser(this.userForm.value).subscribe({
      next: () => {
        this.successMessage = 'Akaun pengguna berjaya diwujudkan!';
        this.userForm.reset({ status: 'active', role_id: '', sector_id: '' });
        this.loadUsers();
        this.isLoading = false;
        setTimeout(() => {
          this.successMessage = null;
          this.cdr.detectChanges();
        }, 3000);
      },
      error: (err) => {
        this.errorMessage = err.error?.error || 'Ralat semasa membuat pengguna.';
        this.isLoading = false;
        this.cdr.detectChanges();
      }
    });
  }

  deleteUser(id: number, name: string): void {
    if (confirm(`Adakah anda pasti mahu memadam akaun staf: ${name}?`)) {
      this.userService.deleteUser(id).subscribe({
        next: () => {
          this.successMessage = 'Akaun pengguna berjaya dipadam.';
          this.loadUsers();
          setTimeout(() => {
            this.successMessage = null;
            this.cdr.detectChanges();
          }, 3000);
        },
        error: (err) => {
          alert(err.error?.error || 'Gagal memadam akaun pengguna.');
        }
      });
    }
  }

  getInitials(name: string): string {
    if (!name) return 'U';
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();
  }
}
