import { Component, inject, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { UserService } from '../../../../shared/services/user.service';

@Component({
  selector: 'app-edit-user',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  templateUrl: './edit-user.html'
})
export class EditUser implements OnInit {
  private userService = inject(UserService);
  private fb = inject(FormBuilder);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private cd = inject(ChangeDetectorRef);

  userForm!: FormGroup;
  userId!: number;
  roles: any[] = [];
  sectors: any[] = [];
  loading = true;
  submitting = false;

  ngOnInit(): void {
    this.userId = Number(this.route.snapshot.paramMap.get('id'));

    this.userForm = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(3)]],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.minLength(8)]], // Keep optional on updates
      role_id: ['', Validators.required],
      sector_id: ['', Validators.required],
      status: ['', Validators.required]
    });

    this.loadData();
  }

  loadData(): void {
    // Parallel API data retrieval lookup operation
    this.userService.getLookupDependencies().subscribe({
      next: (deps) => {
        this.roles = deps.roles;
        this.sectors = deps.sectors;
        this.cd.detectChanges();

        this.userService.getUserById(this.userId).subscribe({
          next: (user) => {
            this.userForm.patchValue({
              name: user.name,
              email: user.email,
              role_id: user.role_id,
              sector_id: user.sector_id,
              status: user.status
            });
            this.loading = false;
            this.cd.detectChanges();
          },
          error: () => this.router.navigate(['/user-management'])
        });
      }
    });
  }

  onSubmit(): void {
    if (this.userForm.invalid) return;
    this.submitting = true;

    this.userService.updateUser(this.userId, this.userForm.value).subscribe({
      next: () => this.router.navigate(['/user-management']),
      error: (err) => {
        alert(err.error?.error || 'Failed to modify database account profile entries.');
        this.submitting = false;
      }
    });
  }
}