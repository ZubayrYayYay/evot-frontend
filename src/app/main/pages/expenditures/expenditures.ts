import { I18N_IMPORTS, I18n } from '../../../shared/i18n/i18n';
import { CanDirective } from '../../../shared/directives/can.directive';
import { Component, DestroyRef, ElementRef, ViewChild, computed, inject, signal } from '@angular/core';
import { FormBuilder, FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, catchError, debounceTime, distinctUntilChanged, of, switchMap } from 'rxjs';
import { AuthService } from '../../../shared/services/auth.service';
import {
  FinancialYearOption,
  FinancialYearService,
  pickActiveFinancialYear,
} from '../../../shared/services/financial-year.service';
import { OfficialPdfService } from '../../../shared/services/official-pdf.service';
import { ThemeService } from '../../../shared/services/theme.service';
import {
  EchartComponent,
  EchartOption,
  echartPalette,
} from '../../../shared/components/echart/echart';
import {
  ApplicationExpenditureSummary,
  ExpenditureApplicationsSummary,
  ExpenditureDepartmentOption,
  ExpenditureItem,
  ExpenditureRecord,
  ExpenditureService,
} from '../../../shared/services/expenditure.service';
import { allBudgetOptions, budgetError, cents, moneyPattern, signedMoneyPattern } from '../../../shared/budget-ui';

@Component({
  selector: 'app-expenditures',
  imports: [...I18N_IMPORTS, CanDirective, ReactiveFormsModule, RouterLink, EchartComponent],
  templateUrl: './expenditures.html',
  styleUrls: ['../../../shared/components/budget-workspace.css', './expenditures.css'],
})
export class Expenditures {
  private service = inject(ExpenditureService);
  private financialYearService = inject(FinancialYearService);
  readonly auth = inject(AuthService);
  private pdf = inject(OfficialPdfService);
  private theme = inject(ThemeService);
  readonly pdfExporting = signal(false);
  private i18n = inject(I18n);
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private destroyRef = inject(DestroyRef);

  private reloadApplications$ = new Subject<void>();
  private reloadEntries$ = new Subject<void>();
  private reloadOptions$ = new Subject<void>();

  @ViewChild('editorDialog', { static: true }) editorDialog!: ElementRef<HTMLDialogElement>;
  @ViewChild('voidDialog', { static: true }) voidDialog!: ElementRef<HTMLDialogElement>;

  readonly viewMode = signal<'applications' | 'entries'>('applications');
  readonly financialYears = signal<FinancialYearOption[]>([]);
  readonly year = signal(new Date().getFullYear());
  readonly availableYears = signal<number[]>([new Date().getFullYear()]);
  readonly departments = signal<ExpenditureDepartmentOption[]>([]);
  readonly sectorId = signal('');
  readonly paymentStatus = signal('');
  readonly entryStatus = signal('posted');
  readonly focusedApplicationId = signal<number | null>(null);
  readonly search = new FormControl('', { nonNullable: true });

  readonly applications = signal<ApplicationExpenditureSummary[]>([]);
  readonly applicationsTotal = signal(0);
  readonly appPage = signal(1);
  readonly summary = signal<ExpenditureApplicationsSummary>({
    approved_total: '0.00',
    paid_total: '0.00',
    remaining_total: '0.00',
    application_count: 0,
    fully_paid_count: 0,
    partial_count: 0,
    unpaid_count: 0,
  });

  readonly entries = signal<ExpenditureRecord[]>([]);
  readonly entriesTotal = signal(0);
  readonly entryPage = signal(1);

  readonly selectableApplications = signal<ApplicationExpenditureSummary[]>([]);
  readonly loading = signal(true);
  readonly entriesLoading = signal(false);
  readonly optionsLoading = signal(false);
  readonly saving = signal(false);
  readonly voiding = signal(false);

  readonly listError = signal('');
  readonly entriesError = signal('');
  readonly optionsError = signal('');
  readonly formError = signal('');
  readonly voidError = signal('');
  readonly success = signal('');
  readonly successParams = signal<unknown[]>([]);

  readonly editingEntryId = signal<number | null>(null);
  readonly requestId = signal('');
  readonly voidTarget = signal<{ id: number; reference: string } | null>(null);

  readonly expenditureForm = this.fb.nonNullable.group({
    fund_application_id: ['', Validators.required],
    paid_on: ['', Validators.required],
    activity: ['', [Validators.required, Validators.maxLength(255)]],
    payee: ['', [Validators.required, Validators.maxLength(255)]],
    voucher_number: ['', [Validators.required, Validators.maxLength(255)]],
    warrant_number: ['', Validators.maxLength(255)],
    lo_number: ['', Validators.maxLength(255)],
    amount: ['', [Validators.required, Validators.min(0.01), Validators.pattern(moneyPattern)]],
    notes: ['', Validators.maxLength(5000)],
  });

  readonly voidForm = this.fb.nonNullable.group({
    reason: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(2000)]],
  });

  readonly paymentStatusOptions = [
    { value: '', label: 'All approved applications' },
    { value: 'unpaid', label: 'Unpaid' },
    { value: 'partial', label: 'Partially paid' },
    { value: 'paid', label: 'Fully paid' },
  ];

  readonly entryStatusOptions = [
    { value: 'posted', label: 'Recorded' },
    { value: 'voided', label: 'Voided' },
    { value: '', label: 'All records' },
  ];

  get isMobile() {
    return this.router.url.startsWith('/mobile');
  }

  get applicationLink() {
    return this.isMobile ? '/mobile/fund-application' : '/fund-application';
  }

  get reportLink() {
    return this.isMobile ? '/mobile/others/reports' : '/reports';
  }

  get appTotalPages() {
    return Math.max(1, Math.ceil(this.applicationsTotal() / 10));
  }

  get entryTotalPages() {
    return Math.max(1, Math.ceil(this.entriesTotal() / 10));
  }

  get overallPercentage() {
    const approved = Number(this.summary().approved_total || 0);
    if (approved <= 0) return 0;
    const paid = Number(this.summary().paid_total || 0);
    return Math.min(100, Math.round((paid / approved) * 10000) / 100);
  }

  get selectedApplication(): ApplicationExpenditureSummary | undefined {
    const id = Number(this.expenditureForm.controls.fund_application_id.value);
    if (!id) return undefined;
    return (
      this.selectableApplications().find((a) => a.id === id) ??
      this.applications().find((a) => a.id === id)
    );
  }

  get maxEditableCents(): number {
    const app = this.selectedApplication;
    if (!app) return 0;
    const editingId = this.editingEntryId();
    if (!editingId) return cents(app.remaining_amount);
    const existing = app.expenditures.find((e) => e.id === editingId && !e.voided_at);
    return cents(app.remaining_amount) + cents(existing?.amount ?? 0);
  }

  get maxEditableAmount(): number {
    return this.maxEditableCents / 100;
  }

  get amountProblem(): string {
    const value = this.expenditureForm.controls.amount.value;
    if (!value) return '';
    if (this.auth.allowNegativeBalances()) {
      if (!signedMoneyPattern.test(value) || cents(value) === 0) {
        return 'Enter a non-zero amount with no more than 2 decimal places.';
      }
      return '';
    }
    if (!moneyPattern.test(value) || cents(value) < 1) {
      return 'Enter at least RM 0.01, with no more than 2 decimal places.';
    }
    if (this.selectedApplication && cents(value) > this.maxEditableCents) {
      return 'This payment exceeds the remaining approved amount.';
    }
    return '';
  }

  get remainingAfterPayment(): number {
    return (this.maxEditableCents - cents(this.expenditureForm.controls.amount.value)) / 100;
  }

  ngOnInit() {
    const queryYear = Number(this.route.snapshot.queryParamMap.get('year'));
    const hasQueryYear = Number.isInteger(queryYear) && queryYear >= 1901 && queryYear <= 2155;
    if (hasQueryYear) {
      this.year.set(queryYear);
    }
    const queryAppId = Number(this.route.snapshot.queryParamMap.get('application_id'));
    if (Number.isInteger(queryAppId) && queryAppId > 0) {
      this.focusedApplicationId.set(queryAppId);
    }

    this.reloadApplications$
      .pipe(
        switchMap(() => {
          this.loading.set(true);
          this.listError.set('');
          return this.service
            .getApplications({
              fiscal_year: this.year(),
              sector_id: this.sectorId(),
              payment_status: this.paymentStatus(),
              search: this.search.value.trim(),
              application_id: this.focusedApplicationId(),
              page: this.appPage(),
              limit: 10,
            })
            .pipe(
              catchError((e) => {
                this.listError.set(
                  budgetError(e, 'Could not load expenditures. Please try again.'),
                );
                return of(null);
              }),
            );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((res) => {
        if (res) {
          this.applications.set(res.applications ?? []);
          this.applicationsTotal.set(res.total ?? 0);
          this.summary.set(
            res.summary ?? {
              approved_total: '0.00',
              paid_total: '0.00',
              remaining_total: '0.00',
              application_count: 0,
              fully_paid_count: 0,
              partial_count: 0,
              unpaid_count: 0,
            },
          );
          this.departments.set(res.departments ?? []);
          const merged = new Set<number>([
            ...this.financialYears().map((f) => f.year),
            ...(res.years ?? []),
            this.year(),
          ]);
          this.availableYears.set([...merged].sort((a, b) => b - a));
        }
        this.loading.set(false);
      });

    this.reloadEntries$
      .pipe(
        switchMap(() => {
          this.entriesLoading.set(true);
          this.entriesError.set('');
          return this.service
            .getEntries({
              fiscal_year: this.year(),
              sector_id: this.sectorId(),
              fund_application_id: this.focusedApplicationId(),
              status: this.entryStatus(),
              search: this.search.value.trim(),
              page: this.entryPage(),
              limit: 10,
            })
            .pipe(
              catchError((e) => {
                this.entriesError.set(
                  budgetError(e, 'Could not load payment records. Please try again.'),
                );
                return of(null);
              }),
            );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((res) => {
        if (res) {
          this.entries.set(res.entries ?? []);
          this.entriesTotal.set(res.total ?? 0);
        }
        this.entriesLoading.set(false);
      });

    this.reloadOptions$
      .pipe(
        switchMap(() => {
          this.optionsLoading.set(true);
          this.optionsError.set('');
          return allBudgetOptions<ApplicationExpenditureSummary>((page) =>
            this.service
              .getApplications({
                fiscal_year: this.year(),
                page,
                limit: 100,
              })
              .pipe(
                switchMap((r) =>
                  of({ items: r.applications ?? [], total: r.total ?? 0 }),
                ),
              ),
          ).pipe(
            catchError((e) => {
              this.optionsError.set(
                budgetError(e, 'Could not load approved applications. Retry before saving.'),
              );
              return of([]);
            }),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((apps) => {
        this.selectableApplications.set(apps);
        this.optionsLoading.set(false);
      });

    this.search.valueChanges
      .pipe(debounceTime(300), distinctUntilChanged(), takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.appPage.set(1);
        this.entryPage.set(1);
        this.loadActive();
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
        if (!hasQueryYear && activeYear !== null) {
          this.year.set(activeYear);
        }
        const merged = new Set<number>([...list.map((f) => f.year), this.year()]);
        this.availableYears.set([...merged].sort((a, b) => b - a));
        this.loadAll();
      });
  }

  loadAll() {
    this.reloadApplications$.next();
    if (this.viewMode() === 'entries') {
      this.reloadEntries$.next();
    }
    if (this.auth.hasPermission('create_expenditure') || this.auth.hasPermission('update_expenditure')) {
      this.reloadOptions$.next();
    }
  }

  loadActive() {
    this.reloadApplications$.next();
    if (this.viewMode() === 'entries') {
      this.reloadEntries$.next();
    }
  }

  switchMode(mode: 'applications' | 'entries') {
    if (this.viewMode() === mode) return;
    this.viewMode.set(mode);
    if (mode === 'entries') {
      this.entryPage.set(1);
      this.reloadEntries$.next();
    } else {
      this.appPage.set(1);
      this.reloadApplications$.next();
    }
  }

  changeYear(rawValue: string) {
    const parsed = Number(rawValue);
    if (!Number.isInteger(parsed) || parsed < 1901 || parsed > 2155) return;
    this.year.set(parsed);
    this.sectorId.set('');
    this.focusedApplicationId.set(null);
    this.appPage.set(1);
    this.entryPage.set(1);
    this.loadAll();
  }

  changeDepartment(value: string) {
    this.sectorId.set(value);
    this.appPage.set(1);
    this.entryPage.set(1);
    this.loadActive();
  }

  changePaymentStatus(value: string) {
    this.paymentStatus.set(value);
    this.appPage.set(1);
    this.reloadApplications$.next();
  }

  changeEntryStatus(value: string) {
    this.entryStatus.set(value);
    this.entryPage.set(1);
    this.reloadEntries$.next();
  }

  clearFocusedApplication() {
    this.focusedApplicationId.set(null);
    this.appPage.set(1);
    this.entryPage.set(1);
    void this.router.navigate([], { relativeTo: this.route, queryParams: {} });
    this.loadActive();
  }

  clearFilters() {
    this.search.setValue('', { emitEvent: false });
    this.sectorId.set('');
    this.paymentStatus.set('');
    this.entryStatus.set('posted');
    this.focusedApplicationId.set(null);
    this.appPage.set(1);
    this.entryPage.set(1);
    this.loadActive();
  }

  changeAppPage(value: number) {
    if (value >= 1 && value <= this.appTotalPages && !this.loading()) {
      this.appPage.set(value);
      this.reloadApplications$.next();
    }
  }

  changeEntryPage(value: number) {
    if (value >= 1 && value <= this.entryTotalPages && !this.entriesLoading()) {
      this.entryPage.set(value);
      this.reloadEntries$.next();
    }
  }

  paymentStatusLabel(status: string): string {
    return (
      this.paymentStatusOptions.find((o) => o.value === status)?.label ??
      (status === 'partial' ? 'Partially paid' : status === 'paid' ? 'Fully paid' : 'Unpaid')
    );
  }

  isFundActive(app: ApplicationExpenditureSummary): boolean {
    const status = app.sector_allocation?.vot_allocation?.master_fund?.status;
    return !status || status === 'active';
  }

  openCreateModal(app?: ApplicationExpenditureSummary) {
    if (!this.auth.hasPermission('create_expenditure')) return;
    this.editingEntryId.set(null);
    this.formError.set('');
    this.requestId.set(this.generateUuid());
    const d = new Date();
    const todayLocal = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    const defaultDate =
      Number(todayLocal.slice(0, 4)) === this.year() ? todayLocal : `${this.year()}-12-31`;

    this.expenditureForm.reset({
      fund_application_id: app ? String(app.id) : '',
      paid_on: defaultDate,
      activity: app ? app.title : '',
      payee: '',
      voucher_number: '',
      warrant_number: '',
      lo_number: '',
      amount: app && Number(app.remaining_amount) > 0 ? String(app.remaining_amount) : '',
      notes: '',
    });
    this.expenditureForm.controls.amount.setValidators(
      this.auth.allowNegativeBalances()
        ? [Validators.required, Validators.pattern(signedMoneyPattern)]
        : [Validators.required, Validators.min(0.01), Validators.pattern(moneyPattern)],
    );
    this.expenditureForm.controls.amount.updateValueAndValidity();
    this.expenditureForm.controls.fund_application_id.enable();
    if (!this.selectableApplications().length) {
      this.reloadOptions$.next();
    }
    this.editorDialog.nativeElement.showModal?.();
  }

  openEditModal(entry: ExpenditureItem | ExpenditureRecord, applicationId?: number) {
    if (!this.auth.hasPermission('update_expenditure') || entry.voided_at) return;
    const appId =
      applicationId ??
      ('lines' in entry ? entry.lines[0]?.fund_application_id ?? undefined : undefined);
    if (!appId) return;

    const amount = 'lines' in entry ? entry.lines[0]?.amount ?? '0.00' : entry.amount;
    this.editingEntryId.set(entry.id);
    this.formError.set('');
    this.expenditureForm.reset({
      fund_application_id: String(appId),
      paid_on: entry.paid_on,
      activity: entry.activity,
      payee: entry.payee,
      voucher_number: entry.voucher_number,
      warrant_number: entry.warrant_number ?? '',
      lo_number: entry.lo_number ?? '',
      amount: String(amount),
      notes: entry.notes ?? '',
    });
    this.expenditureForm.controls.amount.setValidators(
      this.auth.allowNegativeBalances()
        ? [Validators.required, Validators.pattern(signedMoneyPattern)]
        : [Validators.required, Validators.min(0.01), Validators.pattern(moneyPattern)],
    );
    this.expenditureForm.controls.amount.updateValueAndValidity();
    this.expenditureForm.controls.fund_application_id.disable();
    this.editorDialog.nativeElement.showModal?.();
  }

  closeEditor(event?: Event) {
    if (this.saving()) {
      event?.preventDefault();
      return;
    }
    this.expenditureForm.controls.amount.setValidators(
      this.auth.allowNegativeBalances()
        ? [Validators.required, Validators.pattern(signedMoneyPattern)]
        : [Validators.required, Validators.min(0.01), Validators.pattern(moneyPattern)],
    );
    this.expenditureForm.controls.amount.updateValueAndValidity();
    this.expenditureForm.controls.fund_application_id.enable();
    this.editorDialog.nativeElement.close?.();
  }

  invalidField(name: keyof typeof this.expenditureForm.controls): boolean {
    const ctrl = this.expenditureForm.controls[name];
    return ctrl.touched && ctrl.invalid;
  }

  onSaveExpenditure() {
    this.expenditureForm.markAllAsTouched();
    if (this.expenditureForm.invalid || this.amountProblem || this.saving()) return;

    const raw = this.expenditureForm.getRawValue();
    if (!raw.activity.trim() || !raw.payee.trim() || !raw.voucher_number.trim()) {
      this.formError.set('Enter the activity, supplier/payee and voucher number.');
      return;
    }

    this.saving.set(true);
    this.formError.set('');
    this.success.set('');

    const editingId = this.editingEntryId();
    const request$ = editingId
      ? this.service.update(editingId, {
          paid_on: raw.paid_on,
          activity: raw.activity.trim(),
          payee: raw.payee.trim(),
          voucher_number: raw.voucher_number.trim(),
          warrant_number: raw.warrant_number.trim() || null,
          lo_number: raw.lo_number.trim() || null,
          amount: Number(raw.amount).toFixed(2),
          notes: raw.notes.trim() || null,
        })
      : this.service.create({
          request_id: this.requestId(),
          fund_application_id: Number(raw.fund_application_id),
          paid_on: raw.paid_on,
          activity: raw.activity.trim(),
          payee: raw.payee.trim(),
          voucher_number: raw.voucher_number.trim(),
          warrant_number: raw.warrant_number.trim() || null,
          lo_number: raw.lo_number.trim() || null,
          amount: Number(raw.amount).toFixed(2),
          notes: raw.notes.trim() || null,
        });

    request$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (res) => {
        this.saving.set(false);
        this.expenditureForm.controls.amount.setValidators(
      this.auth.allowNegativeBalances()
        ? [Validators.required, Validators.pattern(signedMoneyPattern)]
        : [Validators.required, Validators.min(0.01), Validators.pattern(moneyPattern)],
    );
    this.expenditureForm.controls.amount.updateValueAndValidity();
    this.expenditureForm.controls.fund_application_id.enable();
        this.editorDialog.nativeElement.close?.();
        this.successParams.set([res.entry?.reference ?? '']);
        this.success.set(
          editingId
            ? 'Expenditure {0} updated.'
            : 'Expenditure {0} recorded.',
        );
        this.loadAll();
      },
      error: (e) => {
        this.saving.set(false);
        this.formError.set(
          budgetError(e, 'Could not save the expenditure. Your entries have been kept.'),
        );
      },
    });
  }

  openVoidModal(entry: { id: number; reference: string }) {
    if (!this.auth.hasPermission('void_expenditure')) return;
    this.voidTarget.set(entry);
    this.voidError.set('');
    this.voidForm.reset({ reason: '' });
    this.voidDialog.nativeElement.showModal?.();
  }

  closeVoid(event?: Event) {
    if (this.voiding()) {
      event?.preventDefault();
      return;
    }
    this.voidDialog.nativeElement.close?.();
  }

  onConfirmVoid() {
    this.voidForm.markAllAsTouched();
    const target = this.voidTarget();
    if (!target || this.voidForm.invalid || this.voiding()) return;

    this.voiding.set(true);
    this.voidError.set('');
    this.success.set('');

    this.service
      .void(target.id, this.voidForm.controls.reason.value.trim())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.voiding.set(false);
          this.voidDialog.nativeElement.close?.();
          this.successParams.set([target.reference]);
          this.success.set('Expenditure {0} voided. The original record is retained.');
          this.loadAll();
        },
        error: (e) => {
          this.voiding.set(false);
          this.voidError.set(budgetError(e, 'Could not void this expenditure. Please try again.'));
        },
      });
  }

  entryAmount(entry: ExpenditureRecord): number {
    return entry.lines.reduce((sum, l) => sum + Number(l.amount || 0), 0);
  }

  entryBudgetLabel(entry: ExpenditureRecord): string {
    const line = entry.lines[0];
    if (!line?.sector_allocation) return '';
    const dept = line.sector_allocation.sector?.shortform || line.sector_allocation.sector?.name || '';
    const vot = line.sector_allocation.vot_allocation?.vot_code || '';
    return `${dept} · ${vot}`;
  }

  readonly detailOpen = signal(false);
  readonly detailLoading = signal(false);
  readonly detailError = signal('');
  readonly detailData = signal<{
    entry: ExpenditureRecord;
    application_summary: any;
    sibling_entries: Array<{
      id: number;
      reference: string;
      paid_on: string;
      activity: string;
      payee: string;
      voucher_number: string;
      amount: string;
      voided_at: string | null;
    }>;
  } | null>(null);

  readonly statusDistributionOption = computed<EchartOption | null>(() => {
    const s = this.summary();
    const total = (s.fully_paid_count ?? 0) + (s.partial_count ?? 0) + (s.unpaid_count ?? 0);
    if (total === 0) return null;
    const p = echartPalette(this.theme.dark());

    return {
      tooltip: {
        trigger: 'item',
        backgroundColor: p.tooltipBg,
        borderColor: p.tooltipBorder,
        textStyle: { color: p.text },
        formatter: '{b}: {c} ({d}%)',
      },
      legend: { bottom: 0, textStyle: { color: p.muted, fontSize: 11 } },
      series: [
        {
          type: 'pie',
          radius: ['45%', '70%'],
          center: ['50%', '43%'],
          label: { show: false },
          itemStyle: { borderRadius: 5, borderWidth: 2, borderColor: 'transparent' },
          data: [
            { name: this.i18n.t('Fully paid'), value: s.fully_paid_count, itemStyle: { color: p.success } },
            { name: this.i18n.t('Partially paid'), value: s.partial_count, itemStyle: { color: p.warning } },
            { name: this.i18n.t('Unpaid'), value: s.unpaid_count, itemStyle: { color: p.neutral } },
          ].filter((d) => d.value > 0),
        },
      ],
    };
  });

  readonly applicationsSpendingOption = computed<EchartOption | null>(() => {
    const apps = this.applications().slice(0, 6);
    if (apps.length === 0) return null;
    const p = echartPalette(this.theme.dark());
    const ordered = [...apps].reverse();

    return {
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        backgroundColor: p.tooltipBg,
        borderColor: p.tooltipBorder,
        textStyle: { color: p.text },
      },
      legend: { top: 0, textStyle: { color: p.muted, fontSize: 11 } },
      grid: { left: 10, right: 16, top: 32, bottom: 10, containLabel: true },
      xAxis: {
        type: 'value',
        axisLabel: {
          color: p.muted,
          formatter: (val: number) => `${(val / 1000).toFixed(0)}k`,
        },
        splitLine: { lineStyle: { color: p.splitLine } },
      },
      yAxis: {
        type: 'category',
        data: ordered.map((a) => a.application_number),
        axisLabel: { color: p.muted, fontSize: 11 },
      },
      series: [
        {
          name: this.i18n.t('Approved budget'),
          type: 'bar',
          itemStyle: { color: p.secondary, borderRadius: [0, 3, 3, 0] },
          data: ordered.map((a) => Number(a.requested_amount)),
        },
        {
          name: this.i18n.t('Total spent'),
          type: 'bar',
          itemStyle: { color: p.success, borderRadius: [0, 3, 3, 0] },
          data: ordered.map((a) => Number(a.paid_amount)),
        },
      ],
    };
  });

  openDetailModal(id: number): void {
    this.detailOpen.set(true);
    this.detailLoading.set(true);
    this.detailError.set('');
    this.detailData.set(null);

    this.service
      .getDetail(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.detailData.set(res);
          this.detailLoading.set(false);
        },
        error: (err) => {
          this.detailError.set(
            budgetError(err, 'Could not load expenditure report details. Please try again.'),
          );
          this.detailLoading.set(false);
        },
      });
  }

  closeDetailModal(): void {
    this.detailOpen.set(false);
  }

  async downloadSummaryPdf(): Promise<void> {
    if (this.pdfExporting() || !this.applications().length) return;
    this.pdfExporting.set(true);
    try {
      await this.pdf.downloadExpenditureSummary(
        this.year(),
        this.summary(),
        this.applications(),
        this.auth.user()?.name,
      );
    } finally {
      this.pdfExporting.set(false);
    }
  }

  async downloadDetailPdf(): Promise<void> {
    const detail = this.detailData();
    if (this.pdfExporting() || !detail) return;
    this.pdfExporting.set(true);
    try {
      await this.pdf.downloadExpenditureDetail(detail, this.auth.user()?.name);
    } finally {
      this.pdfExporting.set(false);
    }
  }

  get payableApplications(): ApplicationExpenditureSummary[] {
    return this.selectableApplications().filter(
      (a) => (this.auth.allowNegativeBalances() || Number(a.remaining_amount) > 0) && this.isFundActive(a),
    );
  }

  private generateUuid(): string {
    return '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, (c) =>
      (
        Number(c) ^
        (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (Number(c) / 4)))
      ).toString(16),
    );
  }
}
