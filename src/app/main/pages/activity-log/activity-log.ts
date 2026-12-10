import { I18N_IMPORTS } from '../../../shared/i18n/i18n';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpParams } from '@angular/common/http';
interface Entry {
  id: number;
  actor_name: string;
  actor_id: number | null;
  module: string;
  action: string;
  outcome: string;
  subject_id: string | null;
  status_code: number;
  changed_fields: string[] | null;
  occurred_at: string;
}
@Component({
  selector: 'app-activity-log',
  imports: [...I18N_IMPORTS, FormsModule],
  templateUrl: './activity-log.html',
  styleUrl: './activity-log.css',
})
export class ActivityLog {
  private http = inject(HttpClient);
  readonly entries = signal<Entry[]>([]);
  readonly total = signal(0);
  readonly pages = signal(1);
  readonly modules = signal<string[]>([]);
  readonly loading = signal(false);
  readonly error = signal('');
  page = 1;
  search = '';
  module = '';
  outcome = '';
  from = '';
  to = '';
  readonly moduleNames: Record<string, string> = {
    auth: 'Authentication',
    users: 'User accounts',
    roles: 'Roles and permissions',
    departments: 'Departments',
    financial_year: 'Financial Years',
    master_fund: 'Master Fund',
    vot_allocation: 'VOT budgets',
    department_allocation: 'Department allocations',
    fund_application: 'Fund Application',
    expenditure: 'Expenditure',
    allocation_transfer: 'Allocation transfers',
    reports: 'Reports',
    profile: 'Profile',
    notifications: 'Notifications',
    settings: 'Settings',
  };
  readonly actions: Record<string, string> = {
    create: 'Created record',
    update: 'Updated record',
    change_status: 'Changed financial year status',
    set_current: 'Set current financial year',
    delete: 'Deleted record',
    login: 'Signed in',
    logout: 'Signed out',
    register: 'Registered account',
    request_password_reset: 'Requested password reset',
    reset_password: 'Reset password',
    change_password: 'Changed password',
    upload_photo: 'Uploaded profile photo',
    remove_photo: 'Removed profile photo',
    approve: 'Approved application',
    reject: 'Rejected application',
    review: 'Reviewed application',
    void: 'Voided payment',
    transfer_vot: 'Transferred a VOT balance',
    transfer_department: 'Transferred a department balance',
    export_excel: 'Prepared Excel export',
    export_csv: 'Prepared CSV export',
    mark_read: 'Marked notification as read',
    mark_all_read: 'Marked all notifications as read',
    notification_preferences: 'Changed notification preferences',
    register_device: 'Registered push device',
    change_language: 'Changed language',
    create_initial_admin: 'Created initial administrator',
  };
  constructor() {
    this.load();
  }
  label(module: string) {
    return this.moduleNames[module] ?? module;
  }
  actionLabel(action: string) {
    return this.actions[action.split('.').at(-1)!] ?? action;
  }
  load(reset = false) {
    if (this.loading()) return;
    if (reset) this.page = 1;
    this.loading.set(true);
    this.error.set('');
    let params = new HttpParams().set('page', this.page).set('limit', 20);
    for (const [key, value] of Object.entries({
      search: this.search,
      module: this.module,
      outcome: this.outcome,
      from: this.from,
      to: this.to,
    }))
      if (value) params = params.set(key, value);
    this.http
      .get<{
        entries: Entry[];
        total: number;
        last_page: number;
        modules: string[];
      }>('/api/activity-logs', { params })
      .subscribe({
        next: (r) => {
          this.entries.set(r.entries);
          this.total.set(r.total);
          this.pages.set(r.last_page);
          this.modules.set(r.modules);
          this.loading.set(false);
        },
        error: (e) => {
          this.loading.set(false);
          this.error.set(
            e.status === 403
              ? 'You do not have permission to view activity logs.'
              : 'Could not load activity logs. Check the date range and try again.',
          );
        },
      });
  }
  move(delta: number) {
    if (this.loading() || this.page + delta < 1 || this.page + delta > this.pages()) return;
    this.page += delta;
    this.load();
  }
  clear() {
    this.search = '';
    this.module = '';
    this.outcome = '';
    this.from = '';
    this.to = '';
    this.load(true);
  }
}
