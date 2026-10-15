import { Component, inject, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators, FormArray, FormControl } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { RoleService } from '../../../../shared/services/role.service';

@Component({
  selector: 'app-edit-role',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  templateUrl: './edit-role.html',
})
export class EditRole implements OnInit {
  private roleService = inject(RoleService);
  private fb = inject(FormBuilder);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);

  roleForm!: FormGroup;
  roleId!: number;
  groupedModules: any[] = [];
  assignedPermissionIds: number[] = [];
  loading = true;

  ngOnInit(): void {
    this.roleId = Number(this.route.snapshot.paramMap.get('id'));

    this.roleForm = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(3)]],
      description: [''],
      permissions: this.fb.array([])
    });

    this.initializeData();
  }

  initializeData(): void {
    // 1. Fetch all system modules with permissions first
    this.roleService.getPermissions().subscribe({
      next: (modules) => {
        this.groupedModules = modules || [];

        // 2. Fetch specific role details and its currently assigned permissions
        this.roleService.getRoleById(this.roleId).subscribe({
          next: (rolePayload) => {
            this.roleForm.patchValue({
              name: rolePayload.name,
              description: rolePayload.description
            });

            const permissionsFormArray = this.roleForm.get('permissions') as FormArray;
            permissionsFormArray.clear();

            // Extract permission IDs from the relationship
            if (rolePayload.permissions && Array.isArray(rolePayload.permissions)) {
              this.assignedPermissionIds = rolePayload.permissions.map((p: any) => p.id);

              // Seed FormArray with initial checked IDs
              this.assignedPermissionIds.forEach(id => {
                permissionsFormArray.push(new FormControl(id));
              });
            }

            this.loading = false;
            this.cdr.detectChanges();
          },
          error: (err) => {
            console.error('Failed to sync role details', err);
            this.loading = false;
          }
        });
      },
      error: (err) => {
        console.error('Could not parse modules pool', err);
        this.loading = false;
      }
    });
  }

  isPermissionChecked(permissionId: number): boolean {
    return this.assignedPermissionIds.includes(permissionId);
  }

  onPermissionToggle(event: any, permissionId: number): void {
    const permissionsFormArray = this.roleForm.get('permissions') as FormArray;

    if (event.target.checked) {
      permissionsFormArray.push(new FormControl(permissionId));
      this.assignedPermissionIds.push(permissionId);
    } else {
      const index = permissionsFormArray.controls.findIndex(x => x.value === permissionId);
      if (index !== -1) {
        permissionsFormArray.removeAt(index);
      }
      this.assignedPermissionIds = this.assignedPermissionIds.filter(id => id !== permissionId);
    }
  }

  onSubmit(): void {
    if (this.roleForm.invalid) return;

    this.roleService.updateRole(this.roleId, this.roleForm.value).subscribe({
      next: () => {
        this.router.navigate(['/role-management']);
      },
      error: (err) => {
        alert(err.error?.error || 'An operational error occurred updating this structural role setup.');
      }
    });
  }
}