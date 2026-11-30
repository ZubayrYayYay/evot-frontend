import { HttpClient, HttpParams } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { budgetError } from '../../../shared/budget-ui';
import { I18N_IMPORTS } from '../../../shared/i18n/i18n';
import { AuthService } from '../../../shared/services/auth.service';
import { ReportDownload } from '../../../shared/services/report-download.service';

interface Metrics {
  budget: string;
  reserved: string;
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
}

@Component({
  selector: 'app-reports',
  imports: [...I18N_IMPORTS, FormsModule],
  templateUrl: './reports.html',
  styleUrl: './finance.css',
})
export class Reports {
  readonly auth = inject(AuthService);
  private http = inject(HttpClient);
  private download = inject(ReportDownload);
  private reportParams = new HttpParams();
  private readonly endpoint = '/api/financial-reports';
  year = new Date().getFullYear();
  quarter = '';
  activityYear: number | null = null;
  fund = '';
  vot = '';
  readonly data = signal<AllocationReport | null>(null);
  readonly choices = signal<Vot[]>([]);
  readonly loading = signal(false);
  readonly exporting = signal(false);
  readonly error = signal('');
  readonly exportError = signal('');

  constructor() {
    void this.load();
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
}
