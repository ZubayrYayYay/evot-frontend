import { Component, inject, OnInit, ChangeDetectorRef } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { CommonModule, CurrencyPipe } from '@angular/common';
import { MasterFundService } from '../../../shared/services/master-fund.service';

@Component({
  selector: 'app-master-fund',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  providers: [CurrencyPipe],
  templateUrl: './master-fund.html',
  styleUrl: './master-fund.css',
})
export class MasterFund implements OnInit {
  private fundService = inject(MasterFundService);
  private fb = inject(FormBuilder);
  private cdr = inject(ChangeDetectorRef);

  fundsList: any[] = [];
  fundForm!: FormGroup;

  totalSiling = 0;
  totalAllocated = 0;
  totalRemaining = 0;
  allocatedPercent = 0;

  successMessage: string | null = null;
  errorMessage: string | null = null;
  isLoading = false;

  ngOnInit(): void {
    this.initForm();
    this.loadFunds();
  }

  initForm(): void {
    const currentYear = new Date().getFullYear();
    this.fundForm = this.fb.group({
      code: ['', [Validators.required]],
      name: ['', [Validators.required, Validators.minLength(3)]],
      source: ['', [Validators.required]],
      total_amount: ['', [Validators.required, Validators.min(0)]],
      fiscal_year: [currentYear, [Validators.required, Validators.min(2000)]],
      description: [''],
      status: ['active', [Validators.required]]
    });
  }

  loadFunds(): void {
    this.isLoading = true;
    this.fundService.getFunds(1, 100, '').subscribe({
      next: (response: any) => {
        this.fundsList = response.funds || [];
        this.calculateTotals();
        this.isLoading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error loading master funds for mobile', err);
        this.isLoading = false;
        this.cdr.detectChanges();
      }
    });
  }

  calculateTotals(): void {
    this.totalSiling = this.fundsList.reduce((acc, f) => acc + Number(f.total_amount || 0), 0);
    this.totalAllocated = this.fundsList.reduce((acc, f) => acc + Number(f.allocated_amount || 0), 0);
    this.totalRemaining = this.fundsList.reduce((acc, f) => acc + Number(f.remaining_balance || 0), 0);
    if (this.totalSiling > 0) {
      this.allocatedPercent = Math.round((this.totalAllocated / this.totalSiling) * 100);
    } else {
      this.allocatedPercent = 0;
    }
  }

  onSubmit(): void {
    if (this.fundForm.invalid) return;

    this.isLoading = true;
    this.errorMessage = null;
    const payload = this.fundForm.value;

    this.fundService.createFund(payload).subscribe({
      next: () => {
        this.successMessage = 'Dana utama berjaya ditambah!';
        const currentYear = new Date().getFullYear();
        this.fundForm.reset({ fiscal_year: currentYear, status: 'active' });
        this.loadFunds();
        this.isLoading = false;
        setTimeout(() => {
          this.successMessage = null;
          this.cdr.detectChanges();
        }, 3000);
      },
      error: (err) => {
        this.errorMessage = err.error?.error || 'Ralat semasa menyimpan dana.';
        this.isLoading = false;
        this.cdr.detectChanges();
      }
    });
  }

  deleteFund(id: number): void {
    if (confirm('Adakah anda pasti mahu memadam dana utama ini? Semua agihan berkaitan mungkin terjejas.')) {
      this.fundService.deleteFund(id).subscribe({
        next: () => {
          this.successMessage = 'Dana utama berjaya dipadam.';
          this.loadFunds();
          setTimeout(() => {
            this.successMessage = null;
            this.cdr.detectChanges();
          }, 3000);
        },
        error: (err) => {
          alert(err.error?.error || 'Gagal memadam dana utama.');
        }
      });
    }
  }
}
