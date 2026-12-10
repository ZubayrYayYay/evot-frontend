import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  bootstrapCalendar3,
  bootstrapCheckCircle,
  bootstrapLock,
  bootstrapPencilSquare,
  bootstrapPlusLg,
  bootstrapSearch,
  bootstrapStarFill,
  bootstrapTrash,
  bootstrapUnlock,
  bootstrapXCircle,
} from '@ng-icons/bootstrap-icons';
import { I18N_IMPORTS, I18n } from '../../../shared/i18n/i18n';
import { CanDirective } from '../../../shared/directives/can.directive';
import { AuthService } from '../../../shared/services/auth.service';
import { OfficialPdfService } from '../../../shared/services/official-pdf.service';
import { ThemeService } from '../../../shared/services/theme.service';
import {
  FinancialYearItem,
  FinancialYearService,
  FinancialYearStatus,
  FinancialYearSummary,
} from '../../../shared/services/financial-year.service';
import {
  EchartComponent,
  EchartOption,
  echartPalette,
} from '../../../shared/components/echart/echart';

@Component({
  selector: 'app-financial-years',
  standalone: true,
  imports: [CommonModule, FormsModule, NgIcon, CanDirective, EchartComponent, ...I18N_IMPORTS],
  providers: [
    provideIcons({
      bootstrapCalendar3,
      bootstrapCheckCircle,
      bootstrapLock,
      bootstrapPencilSquare,
      bootstrapPlusLg,
      bootstrapSearch,
      bootstrapStarFill,
      bootstrapTrash,
      bootstrapUnlock,
      bootstrapXCircle,
    }),
  ],
  templateUrl: './financial-years.html',
  styleUrls: ['../../../shared/components/budget-workspace.css', './financial-years.css'],
})
export class FinancialYears implements OnInit {
  private readonly fyService = inject(FinancialYearService);
  private readonly auth = inject(AuthService);
  private readonly pdf = inject(OfficialPdfService);
  private readonly i18n = inject(I18n);
  private readonly theme = inject(ThemeService);
  readonly pdfExporting = signal(false);

  readonly years = signal<FinancialYearItem[]>([]);
  readonly summary = signal<FinancialYearSummary>({
    total_years: 0,
    active_years: 0,
    locked_years: 0,
    closed_years: 0,
    current_year: null,
  });
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly error = signal('');
  readonly message = signal('');

  search = '';
  statusFilter = '';

  // Create / Edit modal state
  readonly formOpen = signal(false);
  readonly editingId = signal<number | null>(null);
  formYear = new Date().getFullYear() + 1;
  formName = '';
  formStartsOn = `${this.formYear}-01-01`;
  formEndsOn = `${this.formYear}-12-31`;
  formNotes = '';
  formIsCurrent = false;

  // Status transition modal
  readonly statusModalOpen = signal(false);
  readonly statusTarget = signal<FinancialYearItem | null>(null);
  targetStatus: FinancialYearStatus = 'locked';
  syncMasterFunds = true;

  // Delete confirmation modal
  readonly deleteModalOpen = signal(false);
  readonly deleteTarget = signal<FinancialYearItem | null>(null);

  readonly yearComparisonOption = computed<EchartOption | null>(() => {
    const items = [...this.years()].sort((a, b) => a.year - b.year);
    if (items.length === 0) return null;
    const p = echartPalette(this.theme.dark());

    return {
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        backgroundColor: p.tooltipBg,
        borderColor: p.tooltipBorder,
        textStyle: { color: p.text },
      },
      legend: {
        top: 0,
        textStyle: { color: p.muted },
      },
      grid: { left: 16, right: 16, top: 38, bottom: 16, containLabel: true },
      xAxis: {
        type: 'category',
        data: items.map((item) => `FY ${item.year}`),
        axisLabel: { color: p.muted },
      },
      yAxis: {
        type: 'value',
        axisLabel: {
          color: p.muted,
          formatter: (val: number) => `RM ${(val / 1000).toFixed(0)}k`,
        },
        splitLine: { lineStyle: { color: p.splitLine } },
      },
      series: [
        {
          name: this.i18n.t('Master Budget'),
          type: 'bar',
          itemStyle: { color: p.primary, borderRadius: [4, 4, 0, 0] },
          data: items.map((i) => Number(i.master_fund_budget)),
        },
        {
          name: this.i18n.t('VOT Allocated'),
          type: 'bar',
          itemStyle: { color: p.secondary, borderRadius: [4, 4, 0, 0] },
          data: items.map((i) => Number(i.vot_allocated)),
        },
        {
          name: this.i18n.t('Committed'),
          type: 'bar',
          itemStyle: { color: p.warning, borderRadius: [4, 4, 0, 0] },
          data: items.map((i) => Number(i.committed_amount)),
        },
        {
          name: this.i18n.t('Paid'),
          type: 'bar',
          itemStyle: { color: p.success, borderRadius: [4, 4, 0, 0] },
          data: items.map((i) => Number(i.paid_amount)),
        },
      ],
    };
  });

  ngOnInit(): void {
    this.load();
  }

  canUpdate(): boolean {
    return this.auth.hasPermission('update_financial_year');
  }

  canDelete(): boolean {
    return this.auth.hasPermission('delete_financial_year');
  }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    this.fyService.getYears({ search: this.search, status: this.statusFilter }).subscribe({
      next: (res) => {
        this.years.set(res.years ?? []);
        if (res.summary) this.summary.set(res.summary);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(err?.error?.message || this.i18n.t('Failed to load financial years.'));
        this.loading.set(false);
      },
    });
  }

  openCreateModal(): void {
    const maxYear = Math.max(
      new Date().getFullYear(),
      ...this.years().map((y) => y.year)
    );
    const nextYear = maxYear + 1;
    this.editingId.set(null);
    this.formYear = nextYear;
    this.formName = `FY ${nextYear}`;
    this.formStartsOn = `${nextYear}-01-01`;
    this.formEndsOn = `${nextYear}-12-31`;
    this.formNotes = '';
    this.formIsCurrent = false;
    this.error.set('');
    this.formOpen.set(true);
  }

  onYearNumberChange(): void {
    if (this.editingId() !== null) return;
    if (/^\d{4}$/.test(String(this.formYear))) {
      this.formName = `FY ${this.formYear}`;
      this.formStartsOn = `${this.formYear}-01-01`;
      this.formEndsOn = `${this.formYear}-12-31`;
    }
  }

  openEditModal(item: FinancialYearItem): void {
    this.editingId.set(item.id);
    this.formYear = item.year;
    this.formName = item.name;
    this.formStartsOn = item.starts_on;
    this.formEndsOn = item.ends_on;
    this.formNotes = item.notes ?? '';
    this.formIsCurrent = item.is_current;
    this.error.set('');
    this.formOpen.set(true);
  }

  saveForm(): void {
    this.saving.set(true);
    this.error.set('');
    this.message.set('');

    const id = this.editingId();
    const request$ =
      id === null
        ? this.fyService.createYear({
            year: Number(this.formYear),
            name: this.formName.trim(),
            starts_on: this.formStartsOn,
            ends_on: this.formEndsOn,
            notes: this.formNotes.trim(),
            is_current: this.formIsCurrent,
          })
        : this.fyService.updateYear(id, {
            name: this.formName.trim(),
            starts_on: this.formStartsOn,
            ends_on: this.formEndsOn,
            notes: this.formNotes.trim(),
          });

    request$.subscribe({
      next: (res) => {
        this.saving.set(false);
        this.formOpen.set(false);
        this.message.set(res.message);
        this.load();
      },
      error: (err) => {
        this.saving.set(false);
        this.error.set(
          err?.error?.message ||
            err?.error?.error ||
            this.i18n.t('Failed to save financial year.')
        );
      },
    });
  }

  openStatusModal(item: FinancialYearItem, nextStatus: FinancialYearStatus): void {
    this.statusTarget.set(item);
    this.targetStatus = nextStatus;
    this.syncMasterFunds = nextStatus === 'closed' || (item.status === 'closed' && nextStatus === 'active');
    this.error.set('');
    this.statusModalOpen.set(true);
  }

  confirmStatusChange(): void {
    const target = this.statusTarget();
    if (!target) return;

    this.saving.set(true);
    this.error.set('');
    this.message.set('');

    this.fyService.updateStatus(target.id, this.targetStatus, this.syncMasterFunds).subscribe({
      next: (res) => {
        this.saving.set(false);
        this.statusModalOpen.set(false);
        this.statusTarget.set(null);
        this.message.set(res.message);
        this.load();
      },
      error: (err) => {
        this.saving.set(false);
        this.error.set(err?.error?.message || err?.error?.error || this.i18n.t('Failed to update status.'));
      },
    });
  }

  makeCurrent(item: FinancialYearItem): void {
    this.saving.set(true);
    this.error.set('');
    this.message.set('');

    this.fyService.setCurrent(item.id).subscribe({
      next: (res) => {
        this.saving.set(false);
        this.message.set(res.message);
        this.load();
      },
      error: (err) => {
        this.saving.set(false);
        this.error.set(err?.error?.message || err?.error?.error || this.i18n.t('Failed to set current year.'));
      },
    });
  }

  openDeleteModal(item: FinancialYearItem): void {
    this.deleteTarget.set(item);
    this.error.set('');
    this.deleteModalOpen.set(true);
  }

  confirmDelete(): void {
    const target = this.deleteTarget();
    if (!target) return;

    this.saving.set(true);
    this.error.set('');
    this.message.set('');

    this.fyService.deleteYear(target.id).subscribe({
      next: (res) => {
        this.saving.set(false);
        this.deleteModalOpen.set(false);
        this.deleteTarget.set(null);
        this.message.set(res.message);
        this.load();
      },
      error: (err) => {
        this.saving.set(false);
        this.error.set(err?.error?.error || err?.error?.message || this.i18n.t('Failed to delete financial year.'));
      },
    });
  }

  statusBadgeClass(status: FinancialYearStatus): string {
    if (status === 'active') return 'badge-success';
    if (status === 'locked') return 'badge-warning';
    return 'badge-error';
  }

  statusLabel(status: FinancialYearStatus): string {
    if (status === 'active') return 'Active';
    if (status === 'locked') return 'Locked';
    return 'Closed';
  }

  rm(value: string | number | null | undefined): string {
    const num = Number(value ?? 0);
    return `RM ${num.toLocaleString('en-MY', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }

  async downloadPdf(): Promise<void> {
    if (!this.years().length || this.pdfExporting()) return;
    this.pdfExporting.set(true);
    try {
      await this.pdf.downloadFinancialYearsSummary(
        this.years(),
        this.summary(),
        this.auth.user()?.name,
      );
    } finally {
      this.pdfExporting.set(false);
    }
  }
}
