import { I18N_IMPORTS } from '../../../shared/i18n/i18n';
import { CanDirective } from '../../../shared/directives/can.directive';
import {
  Component,
  DestroyRef,
  ElementRef,
  inject,
  OnInit,
  signal,
  ViewChild,
} from '@angular/core';
import { FormBuilder, FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, catchError, debounceTime, distinctUntilChanged, of, switchMap } from 'rxjs';
import {
  FundListResponse,
  MasterFundRecord,
  MasterFundService,
} from '../../../shared/services/master-fund.service';
import {
  FinancialYearOption,
  FinancialYearService,
} from '../../../shared/services/financial-year.service';
import { AuthService } from '../../../shared/services/auth.service';
import { signedMoneyPattern } from '../../../shared/budget-ui';

@Component({
  selector: 'app-master-fund',
  imports: [...I18N_IMPORTS, CanDirective, ReactiveFormsModule, RouterLink],
  templateUrl: './master-fund.html',
  styleUrl: './master-fund.css',
})
export class MasterFund implements OnInit {
  private fundService = inject(MasterFundService);
  private financialYearService = inject(FinancialYearService);
  readonly auth = inject(AuthService);
  private fb = inject(FormBuilder);
  private destroyRef = inject(DestroyRef);
  private router = inject(Router);
  private reload = new Subject<void>();
  @ViewChild('fundDialog', { static: true }) fundDialog!: ElementRef<HTMLDialogElement>;
  @ViewChild('deleteDialog', { static: true }) deleteDialog!: ElementRef<HTMLDialogElement>;
  readonly response = signal<FundListResponse | null>(null);
  readonly financialYears = signal<FinancialYearOption[]>([]);
  readonly loading = signal(true);
  readonly listError = signal('');
  readonly formError = signal('');
  readonly deleteError = signal('');
  readonly success = signal('');
  readonly saving = signal(false);
  readonly deleting = signal(false);
  readonly editing = signal<MasterFundRecord | null>(null);
  readonly pendingDelete = signal<MasterFundRecord | null>(null);
  readonly page = signal(1);
  readonly year = signal('');
  readonly status = signal('');
  readonly search = new FormControl('', { nonNullable: true });
  readonly pageSize = 10;
  readonly fundForm = this.fb.nonNullable.group({
    code: ['', [Validators.required, Validators.maxLength(50)]],
    name: ['', [Validators.required, Validators.maxLength(255)]],
    source: ['', [Validators.required, Validators.maxLength(255)]],
    total_amount: [
      '',
      [Validators.required, Validators.min(0), Validators.pattern(/^\d+(\.\d{1,2})?$/)],
    ],
    fiscal_year: this.fb.control<number | null>(null, [
      Validators.required,
      Validators.min(1901),
      Validators.max(2155),
    ]),
    description: [''],
    status: ['active', Validators.required],
  });
  get funds() {
    return this.response()?.funds ?? [];
  }
  get totalPages() {
    return Math.max(1, Math.ceil((this.response()?.total ?? 0) / this.pageSize));
  }
  get firstRecord() {
    return this.response()?.total ? (this.page() - 1) * this.pageSize + 1 : 0;
  }
  get lastRecord() {
    return Math.min(this.page() * this.pageSize, this.response()?.total ?? 0);
  }
  get allocationLink() {
    return this.router.url.startsWith('/mobile') ? '/mobile/vot-allocation' : '/allocation/vot';
  }
  get defaultYearValue(): string {
    const active = this.defaultActiveYear();
    return active !== null ? String(active) : '';
  }
  get filterYears(): FinancialYearOption[] {
    const configured = this.financialYears();
    if (configured.length > 0) return configured;
    return (this.response()?.years ?? []).map((year) => ({
      id: year,
      year,
      name: `FY ${year}`,
      status: 'active' as const,
      is_current: false,
      starts_on: `${year}-01-01`,
      ends_on: `${year}-12-31`,
    }));
  }
  get formFinancialYears(): FinancialYearOption[] {
    const years = [...this.filterYears];
    const editingFund = this.editing();
    if (editingFund) {
      const editYear = Number(editingFund.fiscal_year);
      if (!years.some((item) => item.year === editYear)) {
        years.push({
          id: editYear,
          year: editYear,
          name: `FY ${editYear}`,
          status: 'active',
          is_current: false,
          starts_on: `${editYear}-01-01`,
          ends_on: `${editYear}-12-31`,
        });
        years.sort((a, b) => b.year - a.year);
      }
    }
    return years;
  }
  get hasActiveFilters(): boolean {
    return Boolean(this.search.value.trim() || this.status());
  }
  get canClearFilters(): boolean {
    return (
      this.hasActiveFilters ||
      (this.defaultYearValue !== '' && this.year() !== this.defaultYearValue)
    );
  }
  defaultActiveYear(years = this.financialYears()): number | null {
    return (
      years.find((y) => y.is_current && y.status === 'active')?.year ??
      years.find((y) => y.status === 'active')?.year ??
      years.find((y) => y.is_current)?.year ??
      years[0]?.year ??
      null
    );
  }

  ngOnInit() {
    this.reload
      .pipe(
        switchMap(() => {
          this.loading.set(true);
          this.listError.set('');
          return this.fundService
            .getFunds(
              this.page(),
              this.pageSize,
              this.search.value.trim(),
              this.year(),
              this.status(),
            )
            .pipe(
              catchError((error) => {
                this.listError.set(
                  error.status === 403
                    ? 'You do not have permission to manage master funds.'
                    : 'Could not load funds. Check your connection and try again.',
                );
                return of(null);
              }),
            );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((response) => {
        this.response.set(response);
        this.loading.set(false);
      });
    this.search.valueChanges
      .pipe(debounceTime(300), distinctUntilChanged(), takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.page.set(1);
        this.loadFunds();
      });
    this.financialYearService
      .getOptions()
      .pipe(
        catchError(() => of({ years: [] })),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(({ years }) => {
        const list = years ?? [];
        this.financialYears.set(list);
        const activeYear = this.defaultActiveYear(list);
        if (activeYear !== null) {
          this.year.set(String(activeYear));
          this.fundForm.controls.fiscal_year.setValue(activeYear);
        }
        this.loadFunds();
      });
  }
  loadFunds() {
    this.reload.next();
  }
  changeYear(value: string) {
    this.year.set(value);
    this.page.set(1);
    this.loadFunds();
  }
  changeStatus(value: string) {
    this.status.set(value);
    this.page.set(1);
    this.loadFunds();
  }
  clearFilters() {
    this.search.setValue('', { emitEvent: false });
    this.year.set(this.defaultYearValue);
    this.status.set('');
    this.page.set(1);
    this.loadFunds();
  }
  changePage(page: number) {
    if (page >= 1 && page <= this.totalPages && !this.loading()) {
      this.page.set(page);
      this.loadFunds();
    }
  }
  percentage(fund: MasterFundRecord) {
    return Number(fund.total_amount) > 0
      ? Math.max(
          0,
          Math.min(100, (Number(fund.allocated_amount) / Number(fund.total_amount)) * 100),
        )
      : 0;
  }
  canDelete(fund: MasterFundRecord) {
    return Number(fund.allocated_amount) === 0 && !fund.vot_allocations_count;
  }
  openCreateModal() {
    this.editing.set(null);
    this.formError.set('');
    this.fundForm.reset({
      code: '',
      name: '',
      source: '',
      total_amount: '',
      fiscal_year: this.defaultActiveYear(),
      description: '',
      status: 'active',
    });
    this.setAmountMinimum(0);
    this.fundDialog.nativeElement.showModal();
  }
  openEditModal(fund: MasterFundRecord) {
    this.editing.set(fund);
    this.formError.set('');
    this.fundForm.reset({
      code: fund.code,
      name: fund.name,
      source: fund.source,
      total_amount: String(fund.total_amount),
      fiscal_year: Number(fund.fiscal_year),
      description: fund.description ?? '',
      status: fund.status,
    });
    this.setAmountMinimum(Number(fund.allocated_amount));
    this.fundDialog.nativeElement.showModal();
  }
  private setAmountMinimum(min: number) {
    const validators = this.auth.allowNegativeBalances()
      ? [Validators.required, Validators.pattern(signedMoneyPattern)]
      : [Validators.required, Validators.min(min), Validators.pattern(/^\d+(\.\d{1,2})?$/)];
    this.fundForm.controls.total_amount.setValidators(validators);
    this.fundForm.controls.total_amount.updateValueAndValidity();
  }
  closeModal() {
    if (!this.saving()) this.fundDialog.nativeElement.close();
  }
  onDialogCancel(event: Event) {
    if (this.saving()) event.preventDefault();
  }
  onSubmit() {
    this.fundForm.markAllAsTouched();
    if (this.fundForm.invalid || this.saving()) return;
    this.saving.set(true);
    this.formError.set('');
    this.success.set('');
    const fund = this.editing();
    const raw = this.fundForm.getRawValue();
    const payload = {
      ...raw,
      fiscal_year: Number(raw.fiscal_year),
    };
    const request = fund
      ? this.fundService.updateFund(fund.id, payload)
      : this.fundService.createFund(payload);
    request.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.saving.set(false);
        this.closeModal();
        this.success.set(fund ? 'Fund updated successfully.' : 'Fund created successfully.');
        if (!fund && String(payload.fiscal_year) !== this.year()) {
          this.year.set(String(payload.fiscal_year));
          this.page.set(1);
        }
        this.loadFunds();
      },
      error: (error) => {
        this.saving.set(false);
        this.formError.set(this.errorText(error, 'Could not save this fund. Please try again.'));
      },
    });
  }
  askDelete(fund: MasterFundRecord) {
    if (!this.canDelete(fund)) return;
    this.pendingDelete.set(fund);
    this.deleteError.set('');
    this.deleteDialog.nativeElement.showModal();
  }
  cancelDelete(event?: Event) {
    if (this.deleting()) event?.preventDefault();
    else this.deleteDialog.nativeElement.close();
  }
  confirmDelete() {
    const fund = this.pendingDelete();
    if (!fund || this.deleting()) return;
    this.deleting.set(true);
    this.deleteError.set('');
    this.fundService
      .deleteFund(fund.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.deleting.set(false);
          this.deleteDialog.nativeElement.close();
          this.pendingDelete.set(null);
          this.success.set('Fund deleted successfully.');
          if (this.funds.length === 1 && this.page() > 1) this.page.update((page) => page - 1);
          this.loadFunds();
        },
        error: (error) => {
          this.deleting.set(false);
          this.deleteError.set(
            this.errorText(error, 'Could not delete this fund. Please try again.'),
          );
        },
      });
  }
  private errorText(
    error: { error?: { errors?: Record<string, string[]>; message?: string; error?: string } },
    fallback: string,
  ) {
    return error.error?.errors
      ? Object.values(error.error.errors).flat().join(' ')
      : error.error?.message || error.error?.error || fallback;
  }
}
