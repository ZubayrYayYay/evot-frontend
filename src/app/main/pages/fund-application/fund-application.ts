import { I18N_IMPORTS } from '../../../shared/i18n/i18n';
import { CanDirective } from '../../../shared/directives/can.directive';
import { Component, DestroyRef, ElementRef, ViewChild, inject, signal } from '@angular/core';
import { FormBuilder, FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, catchError, debounceTime, distinctUntilChanged, map, of, switchMap } from 'rxjs';
import { AuthService } from '../../../shared/services/auth.service';
import { SectorAllocationService } from '../../../shared/services/sector-allocation.service';
import {
  FinancialYearOption,
  FinancialYearService,
  pickActiveFinancialYear,
} from '../../../shared/services/financial-year.service';
import { FundApplicationService } from '../../../shared/services/fund-application.service';
import {
  ApplicationRecord,
  BudgetParent,
  allBudgetOptions,
  budgetError,
  cents,
  moneyPattern,
  signedMoneyPattern,
} from '../../../shared/budget-ui';

@Component({
  selector: 'app-fund-application',
  imports: [...I18N_IMPORTS, CanDirective, ReactiveFormsModule, RouterLink],
  templateUrl: './fund-application.html',
  styleUrl: '../../../shared/components/budget-workspace.css',
})
export class FundApplication {
  private service = inject(FundApplicationService);
  private allocations = inject(SectorAllocationService);
  private financialYearService = inject(FinancialYearService);
  readonly auth = inject(AuthService);
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private destroyRef = inject(DestroyRef);
  private reload = new Subject<void>();
  private reloadPools = new Subject<void>();
  @ViewChild('requestDialog', { static: true }) requestDialog!: ElementRef<HTMLDialogElement>;
  @ViewChild('detailsDialog', { static: true }) detailsDialog!: ElementRef<HTMLDialogElement>;
  @ViewChild('fileInput', { static: true }) fileInput!: ElementRef<HTMLInputElement>;
  readonly applications = signal<ApplicationRecord[]>([]);
  readonly pools = signal<BudgetParent[]>([]);
  readonly departments = signal<{ id: number; name: string; shortform?: string }[]>([]);
  readonly total = signal(0);
  readonly page = signal(1);
  readonly financialYears = signal<FinancialYearOption[]>([]);
  readonly year = signal('');
  readonly status = signal('');
  readonly sectorId = signal('');
  readonly search = new FormControl('', { nonNullable: true });
  readonly loading = signal(true);
  readonly poolsLoading = signal(true);
  readonly listError = signal('');
  readonly poolsError = signal('');
  readonly formError = signal('');
  readonly reviewError = signal('');
  readonly fileError = signal('');
  readonly success = signal('');
  readonly successParams = signal<unknown[]>([]);
  readonly saving = signal(false);
  readonly reviewing = signal(false);
  readonly selected = signal<ApplicationRecord | null>(null);
  readonly selectedFile = signal<File | null>(null);
  readonly statusOptions = [
    { value: '', label: 'All applications' },
    { value: 'pending', label: 'Awaiting review' },
    { value: 'approved', label: 'Approved' },
    { value: 'rejected', label: 'Rejected' },
  ];
  readonly applicationForm = this.fb.nonNullable.group({
    sector_allocation_id: ['', Validators.required],
    title: ['', [Validators.required, Validators.maxLength(255)]],
    requested_amount: [
      '',
      [Validators.required, Validators.min(1), Validators.pattern(moneyPattern)],
    ],
    justification: ['', Validators.required],
  });
  readonly reviewForm = this.fb.nonNullable.group({
    status: ['', Validators.required],
    reviewer_remarks: [''],
  });
  get canReview() {
    return (
      this.auth.hasPermission('approve_fund_application') ||
      this.auth.hasPermission('reject_fund_application')
    );
  }
  get canApplyAnyDepartment() {
    return this.auth.hasPermission('apply_any_fund_application');
  }
  get canCreateApplication() {
    return (
      this.auth.hasPermission('create_fund_application') &&
      (this.canApplyAnyDepartment || !!this.auth.user()?.sector?.id)
    );
  }
  get totalPages() {
    return Math.max(1, Math.ceil(this.total() / 10));
  }
  get allocationLink() {
    return this.router.url.startsWith('/mobile')
      ? '/mobile/sector-allocation'
      : '/allocation/sector';
  }
  get expenditureLink() {
    return this.router.url.startsWith('/mobile')
      ? '/mobile/others/expenditures'
      : '/expenditures';
  }
  get defaultYearValue(): string {
    const active = pickActiveFinancialYear(this.financialYears());
    return active !== null ? String(active) : '';
  }
  get hasActiveFilters(): boolean {
    return Boolean(this.search.value.trim() || this.status() || this.sectorId());
  }
  get canClearFilters(): boolean {
    return (
      this.hasActiveFilters ||
      (this.defaultYearValue !== '' && this.year() !== this.defaultYearValue)
    );
  }
  get selectedPool() {
    return this.pools().find(
      (p) => String(p.id) === this.applicationForm.controls.sector_allocation_id.value,
    );
  }
  get amountProblem() {
    const value = this.applicationForm.controls.requested_amount.value;
    if (!value) return '';
    if (this.auth.allowNegativeBalances()) {
      if (!signedMoneyPattern.test(value) || cents(value) === 0) {
        return 'Enter a non-zero amount with no more than 2 decimal places.';
      }
      return '';
    }
    if (!moneyPattern.test(value) || cents(value) < 100)
      return 'Enter at least RM 1.00, with no more than 2 decimal places.';
    if (this.selectedPool && cents(value) > cents(this.selectedPool.available))
      return 'This request exceeds the available department budget.';
    return '';
  }
  get remainingAfter() {
    return (
      (cents(this.selectedPool?.available) -
        cents(this.applicationForm.controls.requested_amount.value)) /
      100
    );
  }
  ngOnInit() {
    const userSectorId = this.auth.user()?.sector?.id;
    if (userSectorId) {
      this.sectorId.set(String(userSectorId));
    }
    this.auth
      .getSectors()
      .pipe(
        catchError(() => of([])),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((rows) => {
        this.departments.set(rows ?? []);
      });
    this.reload
      .pipe(
        switchMap(() => {
          this.loading.set(true);
          this.listError.set('');
          return this.service
            .getApplications(
              this.page(),
              10,
              this.search.value.trim(),
              this.status(),
              this.sectorId(),
              this.year(),
            )
            .pipe(
              catchError((e) => {
                this.listError.set(
                  budgetError(e, 'Could not load applications. Please try again.'),
                );
                return of(null);
              }),
            );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((res) => {
        this.applications.set(res?.applications ?? []);
        this.total.set(res?.total ?? 0);
        this.loading.set(false);
      });
    this.reloadPools
      .pipe(
        switchMap(() => {
          this.poolsLoading.set(true);
          this.poolsError.set('');
          const scopedSectorId = !this.canApplyAnyDepartment
            ? String(this.auth.user()?.sector?.id ?? '')
            : '';
          if (!this.canApplyAnyDepartment && !scopedSectorId) {
            return of([]);
          }
          return allBudgetOptions<any>((page) =>
            this.allocations
              .getSectorAllocations(page, 100, '', '', scopedSectorId, this.year())
              .pipe(map((r) => ({ items: r.allocations, total: r.total }))),
          ).pipe(
            catchError((e) => {
              this.poolsError.set(
                budgetError(e, 'Could not load department budgets. Retry before submitting.'),
              );
              return of([]);
            }),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((rows) => {
        this.pools.set(
          rows.map((p) => ({
            id: p.id,
            label: `${p.sector?.name ?? 'Department'} | ${p.vot_allocation?.vot_code ?? ''} - ${p.vot_allocation?.name ?? 'VOT'} (${p.vot_allocation?.master_fund?.fiscal_year ?? '-'})`,
            available: Number(p.remaining_amount),
          })),
        );
        this.poolsLoading.set(false);
      });
    this.search.valueChanges
      .pipe(debounceTime(300), distinctUntilChanged(), takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.page.set(1);
        this.load();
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
        const activeYear = pickActiveFinancialYear(list);
        if (activeYear !== null) {
          this.year.set(String(activeYear));
        }
        this.load();
        this.loadPools();
      });
  }
  load() {
    this.reload.next();
  }
  loadPools() {
    if (this.canCreateApplication) this.reloadPools.next();
    else this.poolsLoading.set(false);
  }
  changeYear(value: string) {
    this.year.set(value);
    this.page.set(1);
    this.load();
    this.loadPools();
  }
  changeStatus(value: string) {
    this.status.set(value);
    this.page.set(1);
    this.load();
  }
  changeSector(value: string) {
    this.sectorId.set(value);
    this.page.set(1);
    this.load();
  }
  clearFilters() {
    this.search.setValue('', { emitEvent: false });
    this.year.set(this.defaultYearValue);
    this.status.set('');
    this.sectorId.set('');
    this.page.set(1);
    this.load();
    this.loadPools();
  }
  changePage(value: number) {
    if (value >= 1 && value <= this.totalPages && !this.loading()) {
      this.page.set(value);
      this.load();
    }
  }
  statusLabel(value: string) {
    return this.statusOptions.find((s) => s.value === value)?.label ?? value;
  }
  openSubmitModal() {
    if (!this.canCreateApplication) return;
    this.formError.set('');
    this.removeFile();
    this.applicationForm.controls.requested_amount.setValidators(
      this.auth.allowNegativeBalances()
        ? [Validators.required, Validators.pattern(signedMoneyPattern)]
        : [Validators.required, Validators.min(1), Validators.pattern(moneyPattern)],
    );
    this.applicationForm.controls.requested_amount.updateValueAndValidity();
    this.applicationForm.reset({
      sector_allocation_id: this.route.snapshot.queryParamMap.get('allocation_id') ?? '',
      title: '',
      requested_amount: '',
      justification: '',
    });
    this.loadPools();
    this.requestDialog.nativeElement.showModal();
  }
  closeRequest(event?: Event) {
    if (this.saving()) event?.preventDefault();
    else this.requestDialog.nativeElement.close();
  }
  invalid(name: keyof typeof this.applicationForm.controls) {
    const control = this.applicationForm.controls[name];
    return control.touched && control.invalid;
  }
  onFileChange(event: Event) {
    const file = (event.target as HTMLInputElement).files?.[0];
    this.selectedFile.set(null);
    this.fileError.set('');
    if (!file) return;
    if (!/\.(pdf|doc|docx|jpe?g|png)$/i.test(file.name) || file.size > 5 * 1024 * 1024) {
      this.fileError.set('Choose a PDF, Word document, JPG or PNG no larger than 5 MB.');
      this.fileInput.nativeElement.value = '';
      return;
    }
    this.selectedFile.set(file);
  }
  removeFile() {
    this.selectedFile.set(null);
    this.fileError.set('');
    if (this.fileInput) this.fileInput.nativeElement.value = '';
  }
  onSubmitApplication() {
    this.applicationForm.markAllAsTouched();
    if (
      this.applicationForm.invalid ||
      this.amountProblem ||
      this.fileError() ||
      this.saving() ||
      this.poolsLoading() ||
      this.poolsError()
    )
      return;
    if (!this.selectedPool) {
      this.formError.set('Choose an available department budget. Retry budgets if it is missing.');
      return;
    }
    const values = this.applicationForm.getRawValue();
    if (!values.title.trim() || !values.justification.trim()) {
      this.formError.set('Enter a title and explain why the funds are needed.');
      return;
    }
    const body = new FormData();
    Object.entries(values).forEach(([key, value]) => body.append(key, value.trim()));
    const file = this.selectedFile();
    if (file) body.append('document', file);
    this.saving.set(true);
    this.formError.set('');
    this.success.set('');
    this.service
      .submitApplication(body)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.saving.set(false);
          this.closeRequest();
          this.search.setValue('', { emitEvent: false });
          this.status.set('');
          this.page.set(1);
          this.successParams.set([res.application?.application_number ?? '']);
          this.success.set('Application {0} submitted. It is awaiting review.');
          this.load();
          this.loadPools();
        },
        error: (e) => {
          this.saving.set(false);
          this.formError.set(
            budgetError(e, 'Could not submit your application. Your entries have been kept.'),
          );
        },
      });
  }
  openDetails(app: ApplicationRecord) {
    this.selected.set(app);
    this.reviewError.set('');
    this.reviewForm.reset({ status: '', reviewer_remarks: '' });
    this.detailsDialog.nativeElement.showModal();
  }
  closeDetails(event?: Event) {
    if (this.reviewing()) event?.preventDefault();
    else this.detailsDialog.nativeElement.close();
  }
  onSubmitReview() {
    this.reviewForm.markAllAsTouched();
    const app = this.selected();
    if (
      !app ||
      !this.canReview ||
      app.status !== 'pending' ||
      this.reviewForm.invalid ||
      this.reviewing()
    )
      return;
    this.reviewing.set(true);
    this.reviewError.set('');
    this.success.set('');
    const payload = this.reviewForm.getRawValue();
    this.service
      .reviewApplication(app.id, payload)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.reviewing.set(false);
          this.closeDetails();
          this.successParams.set([app.application_number]);
          this.success.set(
            payload.status === 'approved'
              ? 'Application {0} approved.'
              : 'Application {0} rejected.',
          );
          if (this.applications().length === 1 && this.page() > 1 && this.status())
            this.page.update((p) => p - 1);
          this.load();
          this.loadPools();
        },
        error: (e) => {
          this.reviewing.set(false);
          this.reviewError.set(budgetError(e, 'Could not save the decision. Please try again.'));
        },
      });
  }
}
