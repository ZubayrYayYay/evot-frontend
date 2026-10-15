import { Component, inject, OnInit, ChangeDetectorRef } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { CommonModule, CurrencyPipe } from '@angular/common';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { bootstrapTrash, bootstrapPen, bootstrapPlusCircle, bootstrapSearch, bootstrapWallet2 } from '@ng-icons/bootstrap-icons';
import { MasterFundService } from '../../../shared/services/master-fund.service';

@Component({
  selector: 'app-fund-management',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, NgIcon],
  providers: [
    CurrencyPipe,
    provideIcons({ bootstrapTrash, bootstrapPen, bootstrapPlusCircle, bootstrapSearch, bootstrapWallet2 })
  ],
  templateUrl: './fund-management.html',
  styleUrl: './fund-management.css'
})
export class FundManagement implements OnInit {
  private fundService = inject(MasterFundService);
  private fb = inject(FormBuilder);
  private cdr = inject(ChangeDetectorRef); // <-- Injected ChangeDetectorRef

  fundsList: any[] = [];
  fundForm!: FormGroup;

  searchQuery = '';
  currentPage = 1;
  totalItems = 0;
  pageSize = 10;

  isModalOpen = false;
  isEditing = false;
  currentEditingId: number | null = null;

  successMessage: string | null = null;
  errorMessage: string | null = null;

  ngOnInit(): void {
    this.initForm();
    this.loadFunds();
  }

  initForm(): void {
    const currentYear = new Date().getFullYear();
    this.fundForm = this.fb.group({
      code: ['', [Validators.required, Validators.maxLength(50)]],
      name: ['', [Validators.required, Validators.maxLength(255)]],
      source: ['', [Validators.required, Validators.maxLength(255)]],
      total_amount: ['', [Validators.required, Validators.min(0)]],
      fiscal_year: [currentYear, [Validators.required, Validators.min(2000), Validators.max(2100)]],
      description: [''],
      status: ['active', Validators.required]
    });
  }

  loadFunds(): void {
    this.fundService.getFunds(this.currentPage, this.pageSize, this.searchQuery).subscribe({
      next: (res) => {
        this.fundsList = res.funds || [];
        this.totalItems = res.total || 0;
        this.cdr.detectChanges(); // <-- Triggers UI rendering update upon receiving records
      },
      error: (err) => console.error('Failed syncing master allocation records.', err)
    });
  }

  onSearch(event: any): void {
    this.searchQuery = event.target.value;
    this.currentPage = 1;
    this.loadFunds();
  }

  openCreateModal(): void {
    this.isEditing = false;
    this.currentEditingId = null;
    this.fundForm.reset({ fiscal_year: new Date().getFullYear(), status: 'active' });
    this.fundForm.get('code')?.enable();
    this.isModalOpen = true;
    this.cdr.detectChanges(); // <-- Refresh layout states for modal initialization
  }

  openEditModal(fund: any): void {
    this.isEditing = true;
    this.currentEditingId = fund.id;
    this.fundForm.patchValue(fund);
    this.fundForm.get('code')?.disable(); // Lock code unique keys on edits
    this.isModalOpen = true;
    this.cdr.detectChanges(); // <-- Refresh structural layouts for modal patch updates
  }

  closeModal(): void {
    this.isModalOpen = false;
    this.errorMessage = null;
    this.cdr.detectChanges();
  }

  onSubmit(): void {
    if (this.fundForm.invalid) return;

    const payload = this.fundForm.getRawValue();

    if (this.isEditing && this.currentEditingId) {
      this.fundService.updateFund(this.currentEditingId, payload).subscribe({
        next: () => this.handleSuccess('Active pool capacity altered successfully.'),
        error: (err) => {
          this.errorMessage = err.error?.error || 'Validation error saving changes.';
          this.cdr.detectChanges();
        }
      });
    } else {
      this.fundService.createFund(payload).subscribe({
        next: () => this.handleSuccess('New funding pool registered successfully into master pool.'),
        error: (err) => {
          this.errorMessage = err.error?.error || 'Registry exception caught.';
          this.cdr.detectChanges();
        }
      });
    }
  }

  handleSuccess(msg: string): void {
    this.successMessage = msg;
    this.closeModal();
    this.loadFunds();

    setTimeout(() => {
      this.successMessage = null;
      this.cdr.detectChanges(); // <-- Forces alert component dismissal cleanly out of view tree
    }, 3500);
  }

  deleteFund(id: number): void {
    if (confirm('Are you completely sure you want to drop this Master Fund item? This will remove the entire pool completely.')) {
      this.fundService.deleteFund(id).subscribe({
        next: (res) => {
          this.successMessage = res.message;
          this.loadFunds();

          setTimeout(() => {
            this.successMessage = null;
            this.cdr.detectChanges();
          }, 3500);
        },
        error: (err) => alert(err.error?.error || 'Cascade block warning: Downstream allocations depend on this pool.')
      });
    }
  }
}