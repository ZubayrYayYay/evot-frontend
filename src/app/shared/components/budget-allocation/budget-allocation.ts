import { I18N_IMPORTS } from '../../i18n/i18n';
import { AuthService } from '../../services/auth.service';
import { BalanceTransfer } from './balance-transfer';
import { AllocationReportModalComponent } from './allocation-report-modal';
import { CanDirective } from '../../directives/can.directive';
import {
  Component,
  DestroyRef,
  ElementRef,
  Input,
  OnInit,
  ViewChild,
  inject,
  signal,
} from '@angular/core';
import { FormBuilder, FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  Subject,
  catchError,
  debounceTime,
  distinctUntilChanged,
  forkJoin,
  map,
  of,
  switchMap,
} from 'rxjs';
import { MasterFundService } from '../../services/master-fund.service';
import {
  FinancialYearOption,
  FinancialYearService,
  pickActiveFinancialYear,
} from '../../services/financial-year.service';
import { VotAllocationService } from '../../services/vot-allocation.service';
import { SectorAllocationService } from '../../services/sector-allocation.service';
import { SectorService } from '../../services/sector.service';
import {
  AllocationRow,
  BudgetParent,
  allBudgetOptions,
  budgetError,
  cents,
  moneyPattern,
  signedMoneyPattern,
} from '../../budget-ui';

@Component({
  selector: 'app-budget-allocation',
  imports: [...I18N_IMPORTS, CanDirective, ReactiveFormsModule, RouterLink, BalanceTransfer, AllocationReportModalComponent],
  templateUrl: './budget-allocation.html',
  styleUrl: '../budget-workspace.css',
})
export class BudgetAllocation implements OnInit {
  @Input() kind: 'vot' | 'sector' = 'vot';
  readonly auth = inject(AuthService);
  get canWrite() {
    return (
      this.auth.hasPermission('create_' + (this.isVot ? 'vot_allocation' : 'sector_allocation')) ||
      this.auth.hasPermission('update_' + (this.isVot ? 'vot_allocation' : 'sector_allocation'))
    );
  }
  private funds = inject(MasterFundService);
  private financialYearService = inject(FinancialYearService);
  private vots = inject(VotAllocationService);
  private sectors = inject(SectorAllocationService);
  private departments = inject(SectorService);
  private fb = inject(FormBuilder);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private destroyRef = inject(DestroyRef);
  private reload = new Subject<void>();
  private reloadOptions = new Subject<void>();
  @ViewChild('editor', { static: true }) editor!: ElementRef<HTMLDialogElement>;
  @ViewChild('confirmation', { static: true }) confirmation!: ElementRef<HTMLDialogElement>;
  readonly rows = signal<AllocationRow[]>([]);
  readonly parents = signal<BudgetParent[]>([]);
  readonly departmentOptions = signal<{ id: number; name: string }[]>([]);
  readonly filterDepartments = signal<{ id: number; name: string; shortform?: string }[]>([]);
  readonly total = signal(0);
  readonly page = signal(1);
  readonly financialYears = signal<FinancialYearOption[]>([]);
  readonly year = signal('');
  readonly filter = signal('');
  readonly sectorFilter = signal('');
  readonly search = new FormControl('', { nonNullable: true });
  readonly loading = signal(true);
  readonly optionsLoading = signal(true);
  readonly listError = signal('');
  readonly optionsError = signal('');
  readonly formError = signal('');
  readonly deleteError = signal('');
  readonly success = signal('');
  readonly saving = signal(false);
  readonly deleting = signal(false);
  readonly editing = signal<AllocationRow | null>(null);
  readonly deletingRow = signal<AllocationRow | null>(null);
  readonly form = this.fb.nonNullable.group({
    parent_id: ['', Validators.required],
    sector_id: [''],
    code: [''],
    name: [''],
    amount: ['', [Validators.required, Validators.min(1), Validators.pattern(moneyPattern)]],
    notes: [''],
  });
  get isVot() {
    return this.kind === 'vot';
  }
  get title() {
    return this.isVot ? 'VOT allocations' : 'Department allocations';
  }
  get parentName() {
    return this.isVot ? 'Master fund' : 'VOT budget';
  }
  get usedLabel() {
    return this.isVot ? 'Assigned to departments' : 'Reserved or used';
  }
  transferCompleted() {
    this.success.set('Balance transferred.');
    this.reload.next();
    this.loadOptions();
  }
  get totalPages() {
    return Math.max(1, Math.ceil(this.total() / 10));
  }
  get mobile() {
    return this.router.url.startsWith('/mobile');
  }
  get votLink() {
    return this.mobile ? '/mobile/vot-allocation' : '/allocation/vot';
  }
  get sectorLink() {
    return this.mobile ? '/mobile/sector-allocation' : '/allocation/sector';
  }
  get masterLink() {
    return this.mobile ? '/mobile/others/master-fund' : '/master-fund';
  }
  get applicationLink() {
    return this.mobile ? '/mobile/fund-application' : '/fund-application';
  }
  get canDeleteText() {
    return '';
  }
  get defaultYearValue(): string {
    const active = pickActiveFinancialYear(this.financialYears());
    return active !== null ? String(active) : '';
  }
  get hasActiveFilters(): boolean {
    return Boolean(this.search.value.trim() || this.filter() || (!this.isVot && this.sectorFilter()));
  }
  get canClearFilters(): boolean {
    return (
      this.hasActiveFilters ||
      (this.defaultYearValue !== '' && this.year() !== this.defaultYearValue)
    );
  }
  get selectedParent() {
    return this.parents().find((p) => String(p.id) === this.form.controls.parent_id.value);
  }
  get missingEditingDepartment() {
    const row = this.editing();
    return row?.sectorId && !this.departmentOptions().some((d) => d.id === row.sectorId)
      ? row
      : null;
  }
  get maximum() {
    return (cents(this.selectedParent?.available) + cents(this.editing()?.amount)) / 100;
  }
  get minimum() {
    return this.editing()?.used ?? 1;
  }
  get remainingAfter() {
    return (cents(this.maximum) - cents(this.form.controls.amount.value)) / 100;
  }
  get amountProblem() {
    const value = this.form.controls.amount.value;
    if (!value) return '';
    if (this.auth.allowNegativeBalances()) {
      if (!signedMoneyPattern.test(value) || (!this.editing() && cents(value) === 0)) {
        return 'Enter a non-zero amount with no more than 2 decimal places.';
      }
      return '';
    }
    if (!moneyPattern.test(value)) return 'Enter an amount with no more than 2 decimal places.';
    if (cents(value) < cents(this.minimum)) return 'The amount is below the minimum shown below.';
    if (this.selectedParent && cents(value) > cents(this.maximum))
      return 'This amount exceeds the available budget.';
    return '';
  }
  ngOnInit() {
    if (this.isVot) {
      this.form.controls.code.setValidators([Validators.required, Validators.maxLength(50)]);
      this.form.controls.name.setValidators([Validators.required, Validators.maxLength(255)]);
    } else this.form.controls.sector_id.setValidators(Validators.required);
    this.form.updateValueAndValidity();
    this.reload
      .pipe(
        switchMap(() => {
          this.loading.set(true);
          this.listError.set('');
          const request = this.isVot
            ? this.vots.getVotAllocations(
                this.page(),
                10,
                this.search.value.trim(),
                this.filter(),
                this.year(),
              )
            : this.sectors.getSectorAllocations(
                this.page(),
                10,
                this.search.value.trim(),
                this.filter(),
                this.sectorFilter(),
                this.year(),
              );
          return request.pipe(
            catchError((e) => {
              this.listError.set(budgetError(e, 'Could not load allocations. Please try again.'));
              return of(null);
            }),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((res) => {
        this.rows.set((res?.allocations ?? []).map((r: any) => this.toRow(r)));
        this.total.set(res?.total ?? 0);
        this.loading.set(false);
      });
    this.reloadOptions
      .pipe(
        switchMap(() => {
          this.optionsLoading.set(true);
          this.optionsError.set('');
          const parents = !this.canWrite
            ? this.isVot
              ? this.vots.getSourceOptions(this.year())
              : this.sectors.getSourceOptions(this.year())
            : this.isVot
              ? allBudgetOptions<any>((page) =>
                  this.funds
                    .getFunds(page, 100, '', this.year())
                    .pipe(map((r) => ({ items: r.funds, total: r.total }))),
                )
              : allBudgetOptions<any>((page) =>
                  this.vots
                    .getVotAllocations(page, 100, '', '', this.year())
                    .pipe(map((r) => ({ items: r.allocations, total: r.total }))),
                );
          return forkJoin({
            parents,
            departments:
              this.isVot || !this.canWrite ? of([]) : this.departments.getSectorsAllTrue(),
          }).pipe(
            catchError((e) => {
              this.optionsError.set(
                budgetError(e, 'Could not load budget choices. Retry before saving.'),
              );
              return of(null);
            }),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((res) => {
        this.parents.set(
          (res?.parents ?? []).map((p: any) => ({
            id: p.id,
            label: this.isVot
              ? `${p.code} - ${p.name} (${p.fiscal_year})`
              : `${p.vot_code} - ${p.name} | ${p.master_fund?.name ?? 'Master fund'} (${p.master_fund?.fiscal_year ?? '-'})`,
            available: this.isVot ? Number(p.remaining_balance) : Number(p.remaining_for_sectors),
          })),
        );
        this.departmentOptions.set(res?.departments ?? []);
        this.optionsLoading.set(false);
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
        this.route.queryParamMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
          this.filter.set(
            this.isVot
              ? (params.get('master_fund_id') ?? '')
              : (params.get('preselected_vot_id') ?? params.get('votId') ?? ''),
          );
          if (!this.isVot) {
            const defaultSectorId = this.auth.user()?.sector?.id
              ? String(this.auth.user()!.sector!.id)
              : '';
            this.sectorFilter.set(params.get('sector_id') ?? defaultSectorId);
          }
          this.page.set(1);
          this.load();
        });
        this.loadOptions();
      });
    if (!this.isVot) {
      this.auth
        .getSectors()
        .pipe(
          catchError(() => of([])),
          takeUntilDestroyed(this.destroyRef),
        )
        .subscribe((rows) => {
          this.filterDepartments.set(rows ?? []);
        });
    }
  }
  private toRow(r: any): AllocationRow {
    return {
      id: r.id,
      parentId: this.isVot ? r.master_fund_id : r.vot_allocation_id,
      sectorId: r.sector_id,
      code: this.isVot ? r.vot_code : (r.sector?.shortform ?? ''),
      name: this.isVot ? r.name : (r.sector?.name ?? 'Department'),
      parent: this.isVot
        ? `${r.master_fund?.code ?? ''} - ${r.master_fund?.name ?? 'Master fund'}`
        : `${r.vot_allocation?.vot_code ?? ''} - ${r.vot_allocation?.name ?? 'VOT'}`,
      year: this.isVot ? r.master_fund?.fiscal_year : r.vot_allocation?.master_fund?.fiscal_year,
      amount: Number(r.amount),
      used: Number(this.isVot ? r.allocated_to_sectors : r.spent_amount),
      remaining: Number(this.isVot ? r.remaining_for_sectors : r.remaining_amount),
      notes: (this.isVot ? r.notes : r.remarks) ?? '',
      references: Number(this.isVot ? r.sector_allocations_count : r.applications_count) || 0,
    };
  }
  load() {
    this.reload.next();
  }
  loadOptions() {
    this.reloadOptions.next();
  }
  changeYear(value: string) {
    this.year.set(value);
    this.filter.set('');
    this.page.set(1);
    this.load();
    this.loadOptions();
  }
  changeFilter(value: string) {
    this.filter.set(value);
    this.page.set(1);
    this.load();
  }
  changeSectorFilter(value: string) {
    this.sectorFilter.set(value);
    this.page.set(1);
    this.load();
  }
  clearFilters() {
    this.search.setValue('', { emitEvent: false });
    this.year.set(this.defaultYearValue);
    this.filter.set('');
    this.sectorFilter.set('');
    this.page.set(1);
    this.load();
    this.loadOptions();
  }
  changePage(value: number) {
    if (value >= 1 && value <= this.totalPages && !this.loading()) {
      this.page.set(value);
      this.load();
    }
  }
  progress(row: AllocationRow) {
    return row.amount ? Math.min(100, Math.max(0, (row.used / row.amount) * 100)) : 0;
  }
  canDelete(row: AllocationRow) {
    return !row.used && !row.references;
  }
  open(row: AllocationRow | null = null) {
    if (
      !this.auth.hasPermission(
        (row ? 'update_' : 'create_') + (this.isVot ? 'vot_allocation' : 'sector_allocation'),
      )
    )
      return;
    this.editing.set(row);
    this.formError.set('');
    this.form.enable();
    this.form.controls.amount.setValidators(
      this.auth.allowNegativeBalances()
        ? [Validators.required, Validators.pattern(signedMoneyPattern)]
        : [Validators.required, Validators.min(1), Validators.pattern(moneyPattern)],
    );
    this.form.controls.amount.updateValueAndValidity();
    this.form.reset({
      parent_id: row ? String(row.parentId) : this.filter(),
      sector_id: row?.sectorId ? String(row.sectorId) : '',
      code: row?.code ?? '',
      name: row?.name ?? '',
      amount: row ? String(row.amount) : '',
      notes: row?.notes ?? '',
    });
    this.form.controls.amount.setValidators([
      Validators.required,
      Validators.min(this.minimum),
      Validators.pattern(moneyPattern),
    ]);
    this.form.controls.amount.updateValueAndValidity();
    if (row) {
      this.form.controls.parent_id.disable();
      this.form.controls.code.disable();
      this.form.controls.sector_id.disable();
    }
    this.editor.nativeElement.showModal();
  }
  close(event?: Event) {
    if (this.saving()) event?.preventDefault();
    else this.editor.nativeElement.close();
  }
  invalid(name: keyof typeof this.form.controls) {
    const control = this.form.controls[name];
    return control.touched && control.invalid;
  }
  save() {
    this.form.markAllAsTouched();
    if (
      this.form.invalid ||
      this.amountProblem ||
      this.saving() ||
      this.optionsLoading() ||
      this.optionsError()
    )
      return;
    if (!this.selectedParent) {
      this.formError.set(
        'Choose an available source budget. Retry budget choices if it is missing.',
      );
      return;
    }
    if (
      this.isVot &&
      (!this.form.getRawValue().code.trim() || !this.form.controls.name.value.trim())
    ) {
      this.formError.set('Enter a VOT code and name.');
      return;
    }
    this.saving.set(true);
    this.formError.set('');
    this.success.set('');
    const value = this.form.getRawValue();
    const row = this.editing();
    const payload = this.isVot
      ? {
          master_fund_id: value.parent_id,
          vot_code: value.code.trim(),
          name: value.name.trim(),
          amount: value.amount,
          notes: value.notes,
        }
      : {
          vot_allocation_id: value.parent_id,
          sector_id: value.sector_id,
          amount: value.amount,
          remarks: value.notes,
        };
    const request = this.isVot
      ? row
        ? this.vots.updateVot(row.id, payload)
        : this.vots.createVot(payload)
      : row
        ? this.sectors.updateSectorAllocation(row.id, payload)
        : this.sectors.createSectorAllocation(payload);
    request.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.saving.set(false);
        this.close();
        this.success.set(row ? 'Allocation updated.' : 'Allocation created.');
        this.load();
        this.loadOptions();
      },
      error: (e) => {
        this.saving.set(false);
        this.formError.set(
          budgetError(e, 'Could not save the allocation. Your entries have been kept.'),
        );
      },
    });
  }
  @ViewChild('reportModal') reportModal?: AllocationReportModalComponent;

  openReport(row: AllocationRow) {
    if (this.isVot) {
      this.reportModal?.openVot(row.id);
    } else {
      this.reportModal?.openSector(row.id);
    }
  }

  askDelete(row: AllocationRow) {
    if (this.canDelete(row)) {
      this.deletingRow.set(row);
      this.deleteError.set('');
      this.confirmation.nativeElement.showModal();
    }
  }
  cancelDelete(event?: Event) {
    if (this.deleting()) event?.preventDefault();
    else this.confirmation.nativeElement.close();
  }
  remove() {
    const row = this.deletingRow();
    if (!row || this.deleting()) return;
    this.deleting.set(true);
    const request = this.isVot
      ? this.vots.deleteVot(row.id)
      : this.sectors.deleteSectorAllocation(row.id);
    request.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.deleting.set(false);
        this.cancelDelete();
        this.success.set('Allocation deleted. Its budget is available in the parent budget again.');
        if (this.rows().length === 1 && this.page() > 1) this.page.update((p) => p - 1);
        this.load();
        this.loadOptions();
      },
      error: (e) => {
        this.deleting.set(false);
        this.deleteError.set(budgetError(e, 'Could not delete this allocation. Please try again.'));
      },
    });
  }
}
