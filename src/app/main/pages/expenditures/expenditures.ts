import { I18N_IMPORTS } from '../../../shared/i18n/i18n';
import { Component, inject, signal, ViewChild, ElementRef } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpParams } from '@angular/common/http';
import { AuthService } from '../../../shared/services/auth.service';
import { Router, RouterLink } from '@angular/router';
@Component({
  selector: 'app-expenditures',
  imports: [...I18N_IMPORTS, FormsModule, RouterLink],
  templateUrl: './expenditures.html',
  styleUrl: '../reports/finance.css',
})
export class Expenditures {
  readonly auth = inject(AuthService);
  private http = inject(HttpClient);
  private router = inject(Router);
  @ViewChild('editor') editor?: ElementRef<HTMLDialogElement>;
  @ViewChild('voidDialog') voidDialog?: ElementRef<HTMLDialogElement>;
  year = new Date().getFullYear();
  search = '';
  status = 'posted';
  page = 1;
  total = signal(0);
  entries = signal<any[]>([]);
  options = signal<any>({ allocations: [], applications: [] });
  loading = signal(false);
  saving = signal(false);
  error = signal('');
  formError = signal('');
  message = signal('');
  optionsError = signal('');
  optionsLoading = signal(false);
  draft: any = {};
  voidTarget: any = null;
  reason = '';
  get reportLink() {
    return this.router.url.startsWith('/mobile') ? '/mobile/others/reports' : '/reports';
  }
  constructor() {
    this.reload();
    this.loadOptions();
  }
  changeYear() {
    this.page = 1;
    this.reload();
    this.loadOptions();
  }
  loadOptions() {
    this.optionsLoading.set(true);
    this.optionsError.set('');
    this.options.set({ allocations: [], applications: [] });
    this.http
      .get<any>('/api/expenditures/options', { params: { fiscal_year: this.year } })
      .subscribe({
        next: (v) => {
          this.options.set(v);
          this.optionsLoading.set(false);
        },
        error: () => {
          this.optionsLoading.set(false);
          this.optionsError.set(
            'Could not load budgets and approved applications. Retry before recording a payment.',
          );
        },
      });
  }
  reload() {
    if (this.loading()) return;
    this.loading.set(true);
    this.error.set('');
    const params = new HttpParams()
      .set('fiscal_year', this.year)
      .set('search', this.search)
      .set('status', this.status)
      .set('page', this.page);
    this.http.get<any>('/api/expenditures', { params }).subscribe({
      next: (r) => {
        this.entries.set(r.entries);
        this.total.set(r.total);
        this.loading.set(false);
      },
      error: (e) => {
        this.loading.set(false);
        this.error.set(this.errorText(e, 'Could not load expenditure. Please retry.'));
      },
    });
  }
  open() {
    const d = new Date();
    const today = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    this.draft = {
      request_id: '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, (c) =>
        (
          Number(c) ^
          (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (Number(c) / 4)))
        ).toString(16),
      ),
      paid_on: today,
      activity: '',
      payee: '',
      voucher_number: '',
      warrant_number: '',
      lo_number: '',
      notes: '',
      lines: [this.newLine()],
    };
    this.formError.set('');
    this.editor?.nativeElement.showModal();
  }
  newLine() {
    return { sector_allocation_id: '', fund_application_id: '', amount: '' };
  }
  addLine() {
    this.draft.lines.push(this.newLine());
  }
  applications(id: any) {
    return this.options().applications.filter(
      (a: any) => a.sector_allocation_id === Number(id) && Number(a.unpaid) > 0,
    );
  }
  available(line: any) {
    if (line.fund_application_id)
      return this.options().applications.find((a: any) => a.id === Number(line.fund_application_id))
        ?.unpaid;
    return this.options().allocations.find((a: any) => a.id === Number(line.sector_allocation_id))
      ?.available;
  }
  budgetLabel(a: any) {
    return `${a.sector.shortform || a.sector.name} · ${a.vot_allocation.vot_code} · ${a.vot_allocation.master_fund.name}`;
  }
  totalAmount(e: any) {
    return e.lines.reduce((sum: number, l: any) => sum + Number(l.amount || 0), 0);
  }
  save() {
    if (this.saving()) return;
    this.saving.set(true);
    this.formError.set('');
    const payload = {
      ...this.draft,
      lines: this.draft.lines.map((l: any) => ({
        ...l,
        sector_allocation_id: Number(l.sector_allocation_id),
        fund_application_id: l.fund_application_id ? Number(l.fund_application_id) : null,
      })),
    };
    this.http.post('/api/expenditures', payload).subscribe({
      next: () => {
        this.saving.set(false);
        this.editor?.nativeElement.close();
        this.message.set('Payment recorded. Reports and remaining balances are updated.');
        this.page = 1;
        this.reload();
        this.loadOptions();
      },
      error: (e) => {
        this.saving.set(false);
        this.formError.set(
          this.errorText(
            e,
            'Could not save. Your entries are retained; retry with the same details.',
          ),
        );
      },
    });
  }
  openVoid(entry: any) {
    this.voidTarget = entry;
    this.reason = '';
    this.formError.set('');
    this.voidDialog?.nativeElement.showModal();
  }
  voidEntry() {
    if (this.saving()) return;
    this.saving.set(true);
    this.formError.set('');
    this.http
      .post(`/api/expenditures/${this.voidTarget.id}/void`, { reason: this.reason })
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.voidDialog?.nativeElement.close();
          this.message.set('Payment voided. Its original details and reason are retained.');
          this.reload();
          this.loadOptions();
        },
        error: (e) => {
          this.saving.set(false);
          this.formError.set(this.errorText(e, 'Could not void this payment.'));
        },
      });
  }
  errorText(e: any, fallback: string) {
    return (
      Object.values(e?.error?.errors || {})
        .flat()
        .join(' ') ||
      e?.error?.message ||
      fallback
    );
  }
  go(delta: number) {
    this.page += delta;
    this.reload();
  }
}
