import { HttpClient, HttpParams } from '@angular/common/http';
import { Component, ViewChild, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom, catchError, of } from 'rxjs';
import { budgetError } from '../../../shared/budget-ui';
import { I18N_IMPORTS, I18n } from '../../../shared/i18n/i18n';
import { AuthService } from '../../../shared/services/auth.service';
import {
  FinancialYearOption,
  FinancialYearService,
  pickActiveFinancialYear,
} from '../../../shared/services/financial-year.service';
import { OfficialPdfService } from '../../../shared/services/official-pdf.service';
import { ReportDownload } from '../../../shared/services/report-download.service';
import { ThemeService } from '../../../shared/services/theme.service';
import { AllocationReportModalComponent } from '../../../shared/components/budget-allocation/allocation-report-modal';
import {
  EchartComponent,
  EchartOption,
  echartPalette,
} from '../../../shared/components/echart/echart';

interface Metrics {
  budget: string;
  reserved: string;
  paid?: string;
  available: string;
  submitted: number;
  approved: number;
  rejected: number;
  approved_amount: string;
}
interface Department extends Metrics {
  id: number;
  code: string;
  name: string;
}
interface Vot extends Metrics {
  id: number;
  code: string;
  name: string;
  fund_id: number;
  fund: string;
  assigned: string;
  unassigned: string;
  departments: Department[];
}
interface Transfer {
  id: number;
  kind: 'vot' | 'department';
  fund_label: string;
  vot_label: string | null;
  source_label: string;
  destination_label: string;
  amount: string;
  reason: string;
  actor_name: string;
  occurred_at: string;
}
interface AllocationReport {
  fiscal_year: number;
  activity_year: number;
  quarter: number | null;
  starts_on: string;
  ends_on: string;
  generated_at: string;
  totals: Metrics & { assigned: string; unassigned: string };
  vots: Vot[];
  transfers: Transfer[];
  monthly?: { month: number; amount: string }[];
  department_summary?: {
    code: string;
    name: string;
    allocated: string;
    reserved: string;
    paid: string;
    available: string;
  }[];
}

const REPORT_MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

@Component({
  selector: 'app-reports',
  imports: [...I18N_IMPORTS, FormsModule, EchartComponent, AllocationReportModalComponent],
  templateUrl: './reports.html',
  styleUrl: './finance.css',
})
export class Reports {
  readonly auth = inject(AuthService);
  private financialYearService = inject(FinancialYearService);
  private http = inject(HttpClient);
  private download = inject(ReportDownload);
  private pdf = inject(OfficialPdfService);
  private theme = inject(ThemeService);
  private i18n = inject(I18n);
  private reportParams = new HttpParams();
  private readonly endpoint = '/api/financial-reports';
  readonly financialYears = signal<FinancialYearOption[]>([]);
  year = new Date().getFullYear();
  quarter = '';
  activityYear: number | null = null;
  fund = '';
  vot = '';
  readonly data = signal<AllocationReport | null>(null);
  @ViewChild('reportModal') reportModal?: AllocationReportModalComponent;
  readonly choices = signal<Vot[]>([]);
  readonly loading = signal(false);
  readonly exporting = signal(false);
  readonly error = signal('');
  readonly exportError = signal('');

  readonly votChartOption = computed<EchartOption | null>(() => {
    const report = this.data();
    const vots = report?.vots ?? [];
    if (vots.length === 0) return null;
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
      grid: { left: 12, right: 16, top: 36, bottom: 16, containLabel: true },
      xAxis: {
        type: 'category',
        data: vots.map((v) => v.code),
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
          name: this.i18n.t('Total allocation'),
          type: 'bar',
          itemStyle: { color: p.primary, borderRadius: [3, 3, 0, 0] },
          data: vots.map((v) => Number(v.budget)),
        },
        {
          name: this.i18n.t('Assigned'),
          type: 'bar',
          itemStyle: { color: p.secondary, borderRadius: [3, 3, 0, 0] },
          data: vots.map((v) => Number(v.assigned)),
        },
        {
          name: this.i18n.t('Reserved or used'),
          type: 'bar',
          itemStyle: { color: p.warning, borderRadius: [3, 3, 0, 0] },
          data: vots.map((v) => Number(v.reserved)),
        },
        ...(this.auth.expenditureEnabled()
          ? [
              {
                name: this.i18n.t('Actual paid'),
                type: 'bar' as const,
                itemStyle: { color: p.success, borderRadius: [3, 3, 0, 0] },
                data: vots.map((v) => Number(v.paid ?? 0)),
              },
            ]
          : []),
      ],
    };
  });

  readonly monthlyChartOption = computed<EchartOption | null>(() => {
    const report = this.data();
    const monthly = report?.monthly ?? [];
    if (monthly.length === 0) return null;
    const p = echartPalette(this.theme.dark());

    return {
      tooltip: {
        trigger: 'axis',
        backgroundColor: p.tooltipBg,
        borderColor: p.tooltipBorder,
        textStyle: { color: p.text },
      },
      grid: { left: 12, right: 16, top: 20, bottom: 14, containLabel: true },
      xAxis: {
        type: 'category',
        data: REPORT_MONTHS,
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
          name: this.i18n.t('Actual paid'),
          type: 'line',
          smooth: true,
          itemStyle: { color: p.success },
          lineStyle: { width: 3, color: p.success },
          areaStyle: { color: 'rgba(22, 163, 74, 0.16)' },
          data: monthly.map((m) => Number(m.amount)),
        },
      ],
    };
  });

  readonly departmentShareOption = computed<EchartOption | null>(() => {
    const report = this.data();
    const depts = report?.department_summary ?? [];
    if (depts.length === 0) return null;
    const p = echartPalette(this.theme.dark());

    return {
      tooltip: {
        trigger: 'item',
        backgroundColor: p.tooltipBg,
        borderColor: p.tooltipBorder,
        textStyle: { color: p.text },
        formatter: '{b}: RM {c} ({d}%)',
      },
      legend: {
        bottom: 0,
        type: 'scroll',
        textStyle: { color: p.muted, fontSize: 11 },
      },
      series: [
        {
          type: 'pie',
          radius: ['42%', '68%'],
          center: ['50%', '43%'],
          label: { show: false },
          itemStyle: { borderRadius: 5, borderWidth: 2, borderColor: 'transparent' },
          data: depts.slice(0, 8).map((d) => ({
            name: d.code,
            value: Number(d.allocated),
          })),
        },
      ],
    };
  });

  constructor() {
    this.financialYearService
      .getOptions()
      .pipe(catchError(() => of({ years: [] })))
      .subscribe(({ years }) => {
        const list = years ?? [];
        this.financialYears.set(list);
        const activeYear = pickActiveFinancialYear(list);
        if (activeYear !== null) this.year = activeYear;
        void this.load();
      });
  }

  get funds() {
    return [...new Map(this.choices().map((vot) => [vot.fund_id, vot.fund]))].map(([id, name]) => ({ id, name }));
  }

  get vots() {
    return this.choices().filter((vot) => !this.fund || vot.fund_id === Number(this.fund));
  }

  yearChanged() {
    this.fund = '';
    this.vot = '';
    this.choices.set([]);
    void this.load();
  }

  async load() {
    if (this.loading() || this.exporting()) return;
    this.error.set('');
    this.exportError.set('');
    this.data.set(null);
    if (!Number.isInteger(this.year) || this.year < 1901 || this.year > 2155) {
      this.error.set('Enter a valid financial year.');
      return;
    }
    if (this.activityYear !== null && (!Number.isInteger(this.activityYear) || this.activityYear < 1901 || this.activityYear > 2155)) {
      this.error.set('Enter a valid activity year.');
      return;
    }
    let params = new HttpParams().set('fiscal_year', this.year);
    if (this.activityYear !== null) params = params.set('activity_year', this.activityYear);
    if (this.quarter) params = params.set('quarter', this.quarter);
    if (this.fund) params = params.set('master_fund_id', this.fund);
    if (this.vot) params = params.set('vot_allocation_id', this.vot);
    this.loading.set(true);
    try {
      const report = await firstValueFrom(this.http.get<AllocationReport>(this.endpoint + '/allocations', { params }));
      this.data.set(report);
      this.reportParams = params;
      if (!params.has('master_fund_id') && !params.has('vot_allocation_id')) this.choices.set(report.vots);
    } catch (error) {
      this.error.set(budgetError(error, 'Could not load the report. Please retry.'));
    } finally {
      this.loading.set(false);
    }
  }

  async export(kind: 'excel' | 'csv') {
    const report = this.data();
    if (!report || this.exporting() || this.loading() || (kind === 'excel' && report.quarter)) return;
    this.exporting.set(true);
    this.exportError.set('');
    try {
      const blob = await firstValueFrom(
        this.http.get(this.endpoint + (kind === 'excel' ? '/excel' : '/allocations/csv'), {
          params: this.reportParams,
          responseType: 'blob',
        }),
      );
      const period = (report.activity_year === report.fiscal_year ? '' : report.activity_year + '-') + (report.quarter ? 'Q' + report.quarter : 'annual');
      await this.download.save(blob, 'eVOT-' + report.fiscal_year + (kind === 'excel' ? '-report.xlsx' : '-' + period + '-allocations.csv'));
    } catch (error: any) {
      let message = 'Could not download the report. Please retry.';
      if (error.error instanceof Blob) {
        try {
          message = JSON.parse(await error.error.text()).message || message;
        } catch {}
      }
      this.exportError.set(message);
    } finally {
      this.exporting.set(false);
    }
  }

  async downloadPdf() {
    const report = this.data();
    if (!report || this.exporting() || this.loading()) return;
    this.exporting.set(true);
    this.exportError.set('');
    try {
      await this.pdf.downloadAllocationReport(report, this.auth.user()?.name);
    } catch {
      this.exportError.set('Could not download the report. Please retry.');
    } finally {
      this.exporting.set(false);
    }
  }
}
