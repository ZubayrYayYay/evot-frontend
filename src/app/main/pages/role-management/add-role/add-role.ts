import { Component, inject, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators, FormArray, FormControl } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { RoleService } from '../../../../shared/services/role.service';

@Component({
  selector: 'app-add-role',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  templateUrl: './add-role.html',
})
export class AddRole implements OnInit {
  private roleService = inject(RoleService);
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);

  roleForm!: FormGroup;
  // This will now hold an array of System Modules with nested child permissions
  groupedModules: any[] = [];

  ngOnInit(): void {
    this.roleForm = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(3)]],
      description: [''],
      permissions: this.fb.array([]) // Holds flat selection of checked IDs
    });

    this.loadGroupedPermissions();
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

    this.roleService.createRole(this.roleForm.value).subscribe({
      next: () => {
        this.router.navigate(['/role-management']);
      },
      error: (err) => {
        alert(err.error?.error || 'Failed to publish new system role.');
      }
    });
  }
}