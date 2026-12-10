import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

export interface ExpenditureItem {
  id: number;
  reference: string;
  paid_on: string;
  activity: string;
  payee: string;
  voucher_number: string;
  warrant_number: string | null;
  lo_number: string | null;
  notes: string | null;
  amount: string;
  created_by_name?: string | null;
  voided_at?: string | null;
  voided_by_name?: string | null;
  void_reason?: string | null;
}

export interface ApplicationExpenditureSummary {
  id: number;
  application_number: string;
  title: string;
  requested_amount: string;
  created_at: string | null;
  reviewed_at: string | null;
  user?: { id: number; name: string } | null;
  sector_allocation?: {
    id: number;
    sector?: { id: number; name: string; shortform?: string } | null;
    vot_allocation?: {
      id: number;
      vot_code: string;
      name: string;
      master_fund?: { id: number; code: string; name: string; fiscal_year: number; status: string } | null;
    } | null;
  } | null;
  paid_amount: string;
  remaining_amount: string;
  percentage: string;
  payment_status: 'unpaid' | 'partial' | 'paid';
  expenditures: ExpenditureItem[];
}

export interface ExpenditureApplicationsSummary {
  approved_total: string;
  paid_total: string;
  remaining_total: string;
  application_count: number;
  fully_paid_count: number;
  partial_count: number;
  unpaid_count: number;
}

export interface ExpenditureDepartmentOption {
  id: number;
  name: string;
  shortform?: string;
}

export interface ExpenditureApplicationsResponse {
  applications: ApplicationExpenditureSummary[];
  total: number;
  summary: ExpenditureApplicationsSummary;
  departments: ExpenditureDepartmentOption[];
  years: number[];
}

export interface ExpenditureRecordLine {
  id: number;
  sector_allocation_id: number;
  fund_application_id: number | null;
  amount: string;
  sector_allocation?: {
    id: number;
    sector?: { id: number; name: string; shortform?: string } | null;
    vot_allocation?: {
      id: number;
      vot_code: string;
      name: string;
      master_fund?: { id: number; code: string; name: string; fiscal_year: number; status: string } | null;
    } | null;
  } | null;
  fund_application?: {
    id: number;
    application_number: string;
    title: string;
    requested_amount: string;
  } | null;
}

export interface ExpenditureRecord {
  id: number;
  reference: string;
  paid_on: string;
  activity: string;
  payee: string;
  voucher_number: string;
  warrant_number: string | null;
  lo_number: string | null;
  notes: string | null;
  voided_at: string | null;
  void_reason: string | null;
  creator?: { id: number; name: string } | null;
  voider?: { id: number; name: string } | null;
  lines: ExpenditureRecordLine[];
}

export interface ExpenditureEntriesResponse {
  entries: ExpenditureRecord[];
  total: number;
}

export interface CreateExpenditurePayload {
  request_id: string;
  fund_application_id: number;
  paid_on: string;
  activity: string;
  payee: string;
  voucher_number: string;
  warrant_number?: string | null;
  lo_number?: string | null;
  amount: string;
  notes?: string | null;
}

export interface UpdateExpenditurePayload {
  paid_on: string;
  activity: string;
  payee: string;
  voucher_number: string;
  warrant_number?: string | null;
  lo_number?: string | null;
  amount: string;
  notes?: string | null;
}

@Injectable({
  providedIn: 'root',
})
export class ExpenditureService {
  private http = inject(HttpClient);
  private apiUrl = '/api/expenditures';

  getApplications(filters: {
    fiscal_year: number;
    sector_id?: string | number;
    payment_status?: string;
    search?: string;
    application_id?: number | null;
    page?: number;
    limit?: number;
  }): Observable<ExpenditureApplicationsResponse> {
    let params = new HttpParams()
      .set('fiscal_year', String(filters.fiscal_year))
      .set('page', String(filters.page ?? 1))
      .set('limit', String(filters.limit ?? 10));
    if (filters.sector_id) params = params.set('sector_id', String(filters.sector_id));
    if (filters.payment_status) params = params.set('payment_status', filters.payment_status);
    if (filters.search) params = params.set('search', filters.search);
    if (filters.application_id) params = params.set('application_id', String(filters.application_id));

    return this.http.get<ExpenditureApplicationsResponse>(`${this.apiUrl}/applications`, { params });
  }

  getEntries(filters: {
    fiscal_year: number;
    sector_id?: string | number;
    fund_application_id?: number | null;
    status?: string;
    search?: string;
    page?: number;
    limit?: number;
  }): Observable<ExpenditureEntriesResponse> {
    let params = new HttpParams()
      .set('fiscal_year', String(filters.fiscal_year))
      .set('page', String(filters.page ?? 1))
      .set('limit', String(filters.limit ?? 10));
    if (filters.sector_id) params = params.set('sector_id', String(filters.sector_id));
    if (filters.fund_application_id) params = params.set('fund_application_id', String(filters.fund_application_id));
    if (filters.status) params = params.set('status', filters.status);
    if (filters.search) params = params.set('search', filters.search);

    return this.http.get<ExpenditureEntriesResponse>(this.apiUrl, { params });
  }

  create(payload: CreateExpenditurePayload): Observable<{ message: string; entry: ExpenditureRecord }> {
    return this.http.post<{ message: string; entry: ExpenditureRecord }>(this.apiUrl, payload);
  }

  update(id: number, payload: UpdateExpenditurePayload): Observable<{ message: string; entry: ExpenditureRecord }> {
    return this.http.put<{ message: string; entry: ExpenditureRecord }>(`${this.apiUrl}/${id}`, payload);
  }

  void(id: number, reason: string): Observable<{ message: string; entry: ExpenditureRecord }> {
    return this.http.post<{ message: string; entry: ExpenditureRecord }>(`${this.apiUrl}/${id}/void`, { reason });
  }

  getDetail(id: number): Observable<{
    entry: ExpenditureRecord;
    application_summary: {
      id: number;
      application_number: string;
      title: string;
      justification: string;
      applicant_name: string | null;
      approved_amount: string;
      paid_total: string;
      remaining_amount: string;
      department: string | null;
      department_shortform: string | null;
      vot_code: string | null;
      vot_name: string | null;
      master_fund_code: string | null;
      master_fund_name: string | null;
      fiscal_year: number | null;
    } | null;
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
  }> {
    return this.http.get<any>(`${this.apiUrl}/${id}`);
  }
}
