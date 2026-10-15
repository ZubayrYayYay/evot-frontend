import { I18N_IMPORTS } from '../../../shared/i18n/i18n';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpParams } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../../../shared/services/auth.service';
import { APP_RUNTIME } from '../../../shared/services/runtime';
import { ReportDownload } from '../../../shared/services/report-download.service';
import { Router, RouterLink } from '@angular/router';
@Component({
  selector: 'app-reports',
  imports: [...I18N_IMPORTS, FormsModule, RouterLink],
  templateUrl: './reports.html',
  styleUrl: './finance.css',
})
export class Reports {
  readonly auth = inject(AuthService);
  readonly runtime = inject(APP_RUNTIME);
  private http = inject(HttpClient);
  private download = inject(ReportDownload);
  private router = inject(Router);
  year = new Date().getFullYear();
  sector = '';
  vot = '';
  fund = '';
  data = signal<any>(null);
  allRows = signal<any[]>([]);
  loading = signal(false);
  exporting = signal(false);
  error = signal('');
  exportError = signal('');
  view = 'summary';
  readonly months = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ];
  get expenditureLink() {
    return this.router.url.startsWith('/mobile') ? '/mobile/others/expenditures' : '/expenditures';
  }
  constructor() {
    this.load(true);
  }
  params() {
    let p = new HttpParams().set('fiscal_year', this.year);
    if (this.sector) p = p.set('sector_id', this.sector);
    if (this.vot) p = p.set('vot_allocation_id', this.vot);
    if (this.fund) p = p.set('master_fund_id', this.fund);
    return p;
  }
  unique(id: string, label: string) {
    return Array.from(
      new Map(this.allRows().map((r) => [r[id], { id: r[id], label: r[label] }])).values(),
    );
  }
  yearChanged() {
    this.sector = '';
    this.vot = '';
    this.fund = '';
    this.load(true);
  }
  load(options = false) {
    if (this.loading()) return;
    this.loading.set(true);
    this.error.set('');
    this.data.set(null);
    this.http.get<any>('/api/financial-reports', { params: this.params() }).subscribe({
      next: (r) => {
        this.data.set(r);
        if (options) this.allRows.set(r.rows);
        this.loading.set(false);
      },
      error: (e) => {
        this.loading.set(false);
        this.error.set(e.error?.message || 'Could not load the report. Please retry.');
      },
    });
  }
  async export(kind: 'excel' | 'csv') {
    if (this.exporting() || this.loading() || !this.data()) return;
    this.exporting.set(true);
    this.exportError.set('');
    try {
      const blob = await firstValueFrom(
        this.http.get('/api/financial-reports/' + kind, {
          params: this.params(),
          responseType: 'blob',
        }),
      );
      await this.download.save(
        blob,
        `eVOT-${this.year}-report.${kind === 'excel' ? 'xlsx' : 'csv'}`,
      );
    } catch (e: any) {
      let message = 'Could not download the report. Please retry.';
      if (e?.error instanceof Blob) {
        try {
          message = JSON.parse(await e.error.text()).message || message;
        } catch {}
      }
      this.exportError.set(message);
    } finally {
      this.exporting.set(false);
    }
  }
  print() {
    window.print();
  }
}
