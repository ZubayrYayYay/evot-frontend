import { Component, inject, OnInit, ChangeDetectorRef } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { CommonModule, CurrencyPipe } from '@angular/common';
import { catchError, of } from 'rxjs';
import { MasterFundService } from '../../../shared/services/master-fund.service';
import {
  FinancialYearOption,
  FinancialYearService,
} from '../../../shared/services/financial-year.service';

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
  private financialYearService = inject(FinancialYearService);
  private fb = inject(FormBuilder);
  private cdr = inject(ChangeDetectorRef);

  fundsList: any[] = [];
  financialYears: FinancialYearOption[] = [];
  selectedYear = '';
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
    this.financialYearService
      .getOptions()
      .pipe(catchError(() => of({ years: [] })))
      .subscribe(({ years }) => {
        this.financialYears = years ?? [];
        const activeYear = this.defaultActiveYear();
        if (activeYear !== null) {
          this.selectedYear = String(activeYear);
          this.fundForm.patchValue({ fiscal_year: activeYear });
        }
        this.loadFunds();
      });
  }

  defaultActiveYear(): number | null {
    return (
      this.financialYears.find((y) => y.is_current && y.status === 'active')?.year ??
      this.financialYears.find((y) => y.status === 'active')?.year ??
      this.financialYears.find((y) => y.is_current)?.year ??
      this.financialYears[0]?.year ??
      null
    );
  }

  initForm(): void {
    this.fundForm = this.fb.group({
      code: ['', [Validators.required]],
      name: ['', [Validators.required, Validators.minLength(3)]],
      source: ['', [Validators.required]],
      total_amount: ['', [Validators.required, Validators.min(0)]],
      fiscal_year: [null, [Validators.required, Validators.min(1901)]],
      description: [''],
      status: ['active', [Validators.required]]
    });
  }

  changeYear(year: string): void {
    this.selectedYear = year;
    this.loadFunds();
  }

  loadFunds(): void {
    this.isLoading = true;
    this.fundService.getFunds(1, 100, '', this.selectedYear).subscribe({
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
    const payload = {
      ...this.fundForm.value,
      fiscal_year: Number(this.fundForm.value.fiscal_year),
    };

    this.fundService.createFund(payload).subscribe({
      next: () => {
        this.successMessage = 'Dana utama berjaya ditambah!';
        if (String(payload.fiscal_year) !== this.selectedYear) {
          this.selectedYear = String(payload.fiscal_year);
        }
        this.fundForm.reset({ fiscal_year: this.defaultActiveYear(), status: 'active' });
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
