import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  bootstrapArrowLeftRight,
  bootstrapBuilding,
  bootstrapCashStack,
  bootstrapFileText,
  bootstrapGraphUp,
  bootstrapX,
} from '@ng-icons/bootstrap-icons';
import { I18N_IMPORTS, I18n } from '../../i18n/i18n';
import { ThemeService } from '../../services/theme.service';
import { AuthService } from '../../services/auth.service';
import { OfficialPdfService } from '../../services/official-pdf.service';
import { VotAllocationService } from '../../services/vot-allocation.service';
import { SectorAllocationService } from '../../services/sector-allocation.service';
import { EchartComponent, EchartOption, echartPalette } from '../echart/echart';

export interface VotReportData {
  vot: {
    id: number;
    vot_code: string;
    name: string;
    notes: string | null;
    amount: string;
    allocated_to_sectors: string;
    remaining_for_sectors: string;
    committed_amount: string;
    paid_amount: string;
    utilization_percent: number;
    created_at: string | null;
    master_fund: {
      id: number;
      code: string;
      name: string;
      source: string;
      fiscal_year: number;
      status: string;
      total_amount: string;
    };
  };
  departments: Array<{
    id: number;
    sector_id: number;
    shortform: string;
    name: string;
    allocated: string;
    committed: string;
    paid: string;
    remaining: string;
    applications_count: number;
  }>;
  applications: Array<{
    id: number;
    application_number: string;
    title: string;
    department_shortform: string | null;
    department_name: string | null;
    applicant_name: string | null;
    requested_amount: string;
    paid_amount: string;
    status: string;
    created_at: string | null;
    reviewed_at: string | null;
  }>;
  expenditures: Array<{
    id: number;
    reference: string;
    paid_on: string | null;
    activity: string;
    payee: string;
    voucher_number: string;
    warrant_number: string | null;
    lo_number: string | null;
    amount: string;
    department_shortform: string | null;
    application_number: string | null;
    voided_at: string | null;
    void_reason: string | null;
  }>;
  transfers: Array<{
    id: number;
    kind: string;
    amount: string;
    reason: string;
    source_label: string;
    destination_label: string;
    actor_name: string;
    occurred_at: string | null;
  }>;
  monthly_expenditure: Array<{ month: number; amount: string }>;
}

export interface SectorReportData {
  allocation: {
    id: number;
    amount: string;
    spent_amount: string;
    remaining_amount: string;
    paid_amount: string;
    unspent_commitment: string;
    utilization_percent: number;
    remarks: string | null;
    created_at: string | null;
    sector: { id: number; name: string; shortform: string };
    vot: { id: number; vot_code: string; name: string; amount: string };
    master_fund: {
      id: number;
      code: string;
      name: string;
      source: string;
      fiscal_year: number;
      status: string;
    };
  };
  applications: Array<{
    id: number;
    application_number: string;
    title: string;
    applicant_name: string | null;
    requested_amount: string;
    paid_amount: string;
    remaining_amount: string;
    status: string;
    created_at: string | null;
    reviewed_at: string | null;
  }>;
  expenditures: Array<{
    id: number;
    reference: string;
    paid_on: string | null;
    activity: string;
    payee: string;
    voucher_number: string;
    warrant_number: string | null;
    lo_number: string | null;
    amount: string;
    application_number: string | null;
    application_title: string | null;
    voided_at: string | null;
    void_reason: string | null;
  }>;
  transfers: Array<{
    id: number;
    kind: string;
    amount: string;
    reason: string;
    source_label: string;
    destination_label: string;
    actor_name: string;
    occurred_at: string | null;
  }>;
  monthly_expenditure: Array<{ month: number; amount: string }>;
}

const MODAL_MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

@Component({
  selector: 'app-allocation-report-modal',
  standalone: true,
  imports: [CommonModule, NgIcon, EchartComponent, ...I18N_IMPORTS],
  providers: [
    provideIcons({
      bootstrapX,
      bootstrapFileText,
      bootstrapBuilding,
      bootstrapCashStack,
      bootstrapArrowLeftRight,
      bootstrapGraphUp,
    }),
  ],
  templateUrl: './allocation-report-modal.html',
  styleUrl: './allocation-report-modal.css',
})
export class AllocationReportModalComponent {
  private readonly votService = inject(VotAllocationService);
  private readonly sectorService = inject(SectorAllocationService);
  private readonly theme = inject(ThemeService);
  readonly auth = inject(AuthService);
  private readonly pdf = inject(OfficialPdfService);
  private readonly i18n = inject(I18n);

  readonly pdfExporting = signal(false);

  readonly isOpen = signal(false);
  readonly kind = signal<'vot' | 'sector'>('vot');
  readonly loading = signal(false);
  readonly error = signal('');
  readonly tab = signal<'departments' | 'applications' | 'expenditures' | 'transfers'>('departments');

  readonly votData = signal<VotReportData | null>(null);
  readonly sectorData = signal<SectorReportData | null>(null);

  readonly monthlyChartOption = computed<EchartOption | null>(() => {
    const monthly =
      this.kind() === 'vot'
        ? (this.votData()?.monthly_expenditure ?? [])
        : (this.sectorData()?.monthly_expenditure ?? []);
    if (monthly.length === 0) return null;
    const p = echartPalette(this.theme.dark());

    return {
      tooltip: {
        trigger: 'axis',
        backgroundColor: p.tooltipBg,
        borderColor: p.tooltipBorder,
        textStyle: { color: p.text },
      },
      grid: { left: 10, right: 14, top: 18, bottom: 12, containLabel: true },
      xAxis: {
        type: 'category',
        data: MODAL_MONTHS,
        axisLabel: { color: p.muted, fontSize: 11 },
      },
      yAxis: {
        type: 'value',
        axisLabel: {
          color: p.muted,
          fontSize: 11,
          formatter: (val: number) => `RM ${(val / 1000).toFixed(0)}k`,
        },
        splitLine: { lineStyle: { color: p.splitLine } },
      },
      series: [
        {
          name: this.i18n.t('Actual Paid'),
          type: 'bar',
          itemStyle: { color: p.primary, borderRadius: [4, 4, 0, 0] },
          data: monthly.map((m) => Number(m.amount)),
        },
      ],
    };
  });

  readonly departmentsChartOption = computed<EchartOption | null>(() => {
    if (this.kind() !== 'vot') return null;
    const depts = this.votData()?.departments ?? [];
    if (depts.length === 0) return null;
    const p = echartPalette(this.theme.dark());

    return {
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        backgroundColor: p.tooltipBg,
        borderColor: p.tooltipBorder,
        textStyle: { color: p.text },
      },
      legend: { top: 0, textStyle: { color: p.muted, fontSize: 11 } },
      grid: { left: 10, right: 12, top: 32, bottom: 12, containLabel: true },
      xAxis: {
        type: 'category',
        data: depts.map((d) => d.shortform),
        axisLabel: { color: p.muted, fontSize: 11 },
      },
      yAxis: {
        type: 'value',
        axisLabel: {
          color: p.muted,
          fontSize: 11,
          formatter: (val: number) => `${(val / 1000).toFixed(0)}k`,
        },
        splitLine: { lineStyle: { color: p.splitLine } },
      },
      series: [
        {
          name: this.i18n.t('Allocated'),
          type: 'bar',
          itemStyle: { color: p.secondary, borderRadius: [3, 3, 0, 0] },
          data: depts.map((d) => Number(d.allocated)),
        },
        {
          name: this.i18n.t('Committed'),
          type: 'bar',
          itemStyle: { color: p.warning, borderRadius: [3, 3, 0, 0] },
          data: depts.map((d) => Number(d.committed)),
        },
        ...(this.auth.expenditureEnabled()
          ? [
              {
                name: this.i18n.t('Paid'),
                type: 'bar' as const,
                itemStyle: { color: p.success, borderRadius: [3, 3, 0, 0] },
                data: depts.map((d) => Number(d.paid)),
              },
            ]
          : []),
      ],
    };
  });

  openVot(id: number): void {
    this.kind.set('vot');
    this.tab.set('departments');
    this.votData.set(null);
    this.sectorData.set(null);
    this.error.set('');
    this.loading.set(true);
    this.isOpen.set(true);

    this.votService.getVotReport(id).subscribe({
      next: (res: VotReportData) => {
        this.votData.set(res);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(err?.error?.message || this.i18n.t('Could not load allocation report.'));
        this.loading.set(false);
      },
    });
  }

  openSector(id: number): void {
    this.kind.set('sector');
    this.tab.set('applications');
    this.votData.set(null);
    this.sectorData.set(null);
    this.error.set('');
    this.loading.set(true);
    this.isOpen.set(true);

    this.sectorService.getSectorAllocationReport(id).subscribe({
      next: (res: SectorReportData) => {
        this.sectorData.set(res);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(err?.error?.message || this.i18n.t('Could not load allocation report.'));
        this.loading.set(false);
      },
    });
  }

  close(): void {
    this.isOpen.set(false);
  }

  async downloadPdf(): Promise<void> {
    if (this.pdfExporting()) return;
    this.pdfExporting.set(true);
    try {
      const preparedBy = this.auth.user()?.name;
      if (this.kind() === 'vot' && this.votData()) {
        await this.pdf.downloadVotDetailReport(this.votData()!, preparedBy);
      } else if (this.kind() === 'sector' && this.sectorData()) {
        await this.pdf.downloadSectorDetailReport(this.sectorData()!, preparedBy);
      }
    } finally {
      this.pdfExporting.set(false);
    }
  }
}
