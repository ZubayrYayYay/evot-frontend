import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { UserService } from '../../../../shared/services/user.service';

@Component({
  selector: 'app-add-user',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  templateUrl: './add-user.html'
})
export class AddUser implements OnInit {
  private userService = inject(UserService);
  private fb = inject(FormBuilder);
  private router = inject(Router);

  userForm!: FormGroup;
  roles: any[] = [];
  sectors: any[] = [];
  submitting = false;

  ngOnInit(): void {
    this.userForm = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(3)]],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(8)]],
      role_id: ['', Validators.required],
      sector_id: ['', Validators.required],
      status: ['pending', Validators.required]
    });

    this.loadDependencies();
  }

  loadDependencies(): void {
    this.userService.getLookupDependencies().subscribe({
      next: (res) => {
        this.roles = res.roles;
        this.sectors = res.sectors;
      }
    });
  }

  onSubmit(): void {
    if (this.userForm.invalid) return;
    this.submitting = true;

    this.userService.createUser(this.userForm.value).subscribe({
      next: () => this.router.navigate(['/user-management']),
      error: (err) => {
        alert(err.error?.error || 'Validation error processing transaction.');
        this.submitting = false;
      }
    });
  }
}