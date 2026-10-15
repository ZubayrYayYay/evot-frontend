import { Component, inject, OnInit, ChangeDetectorRef } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, FormArray, FormControl, Validators } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { RoleService } from '../../../shared/services/role.service';

@Component({
  selector: 'app-role-management',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './role-management.html',
  styleUrl: './role-management.css',
})
export class RoleManagement implements OnInit {
  private roleService = inject(RoleService);
  private fb = inject(FormBuilder);
  private cdr = inject(ChangeDetectorRef);

  rolesList: any[] = [];
  groupedModules: any[] = [];
  roleForm!: FormGroup;

  successMessage: string | null = null;
  errorMessage: string | null = null;
  isLoading = false;

  ngOnInit(): void {
    this.initForm();
    this.loadRoles();
    this.loadGroupedPermissions();
  }

  initForm(): void {
    this.roleForm = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(3)]],
      description: [''],
      permissions: this.fb.array([])
    });
  }

  loadRoles(): void {
    this.isLoading = true;
    this.roleService.getRoles(100).subscribe({
      next: (response) => {
        this.rolesList = response.roles || [];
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

  loadGroupedPermissions(): void {
    this.roleService.getPermissions().subscribe({
      next: (modules) => {
        this.groupedModules = modules || [];
        this.cdr.detectChanges();
      },
      error: (err) => console.error('Could not load grouped permissions structure', err)
    });
  }

  onPermissionToggle(event: any, permissionId: number): void {
    const permissionsFormArray = this.roleForm.get('permissions') as FormArray;

    if (event.target.checked) {
      permissionsFormArray.push(new FormControl(permissionId));
    } else {
      const index = permissionsFormArray.controls.findIndex(x => x.value === permissionId);
      if (index !== -1) {
        permissionsFormArray.removeAt(index);
      }
    }
  }

  onSubmit(): void {
    if (this.roleForm.invalid) return;

    this.isLoading = true;
    this.errorMessage = null;

    this.roleService.createRole(this.roleForm.value).subscribe({
      next: () => {
        this.successMessage = 'Peranan peranti berjaya dicipta!';
        this.initForm();
        this.loadRoles();
        this.isLoading = false;
        setTimeout(() => {
          this.successMessage = null;
          this.cdr.detectChanges();
        }, 3000);
      },
      error: (err) => {
        this.errorMessage = err.error?.error || 'Ralat semasa mencipta peranan.';
        this.isLoading = false;
        this.cdr.detectChanges();
      }
    });
  }

  deleteRole(id: number, name: string): void {
    if (confirm(`Adakah anda pasti mahu memadam peranan: ${name}?`)) {
      this.roleService.deleteRole(id).subscribe({
        next: () => {
          this.successMessage = 'Peranan berjaya dipadam.';
          this.loadRoles();
          setTimeout(() => {
            this.successMessage = null;
            this.cdr.detectChanges();
          }, 3000);
        },
        error: (err) => {
          alert(err.error?.error || 'Gagal memadam peranan.');
        }
      });
    }
  }
}
