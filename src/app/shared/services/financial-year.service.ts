import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

export type FinancialYearStatus = 'active' | 'locked' | 'closed';

export interface FinancialYearOption {
  id: number;
  year: number;
  name: string;
  status: FinancialYearStatus;
  is_current: boolean;
  starts_on: string;
  ends_on: string;
}

export interface FinancialYearItem extends FinancialYearOption {
  notes: string | null;
  locked_at: string | null;
  locked_by_name: string | null;
  closed_at: string | null;
  closed_by_name: string | null;
  master_fund_count: number;
  master_fund_budget: string;
  vot_allocated: string;
  sector_allocated: string;
  committed_amount: string;
  paid_amount: string;
}

export interface FinancialYearSummary {
  total_years: number;
  active_years: number;
  locked_years: number;
  closed_years: number;
  current_year: number | null;
}

export interface FinancialYearListResponse {
  years: FinancialYearItem[];
  summary: FinancialYearSummary;
}

export function pickActiveFinancialYear(years: FinancialYearOption[]): number | null {
  return (
    years.find((y) => y.is_current && y.status === 'active')?.year ??
    years.find((y) => y.status === 'active')?.year ??
    years.find((y) => y.is_current)?.year ??
    years[0]?.year ??
    null
  );
}

@Injectable({
  providedIn: 'root',
})
export class FinancialYearService {
  private http = inject(HttpClient);
  private apiUrl = '/api/financial-years';

  getOptions(): Observable<{ years: FinancialYearOption[] }> {
    return this.http.get<{ years: FinancialYearOption[] }>(`${this.apiUrl}/options`);
  }

  getYears(params: { search?: string; status?: string } = {}): Observable<FinancialYearListResponse> {
    let httpParams = new HttpParams();
    if (params.search?.trim()) httpParams = httpParams.set('search', params.search.trim());
    if (params.status?.trim()) httpParams = httpParams.set('status', params.status.trim());
    return this.http.get<FinancialYearListResponse>(this.apiUrl, { params: httpParams });
  }

  createYear(payload: {
    year: number;
    name?: string;
    starts_on?: string;
    ends_on?: string;
    notes?: string;
    is_current?: boolean;
  }): Observable<{ message: string; financial_year: FinancialYearItem }> {
    return this.http.post<{ message: string; financial_year: FinancialYearItem }>(
      this.apiUrl,
      payload
    );
  }

  updateYear(
    id: number,
    payload: {
      name?: string;
      starts_on: string;
      ends_on: string;
      notes?: string;
    }
  ): Observable<{ message: string; financial_year: FinancialYearItem }> {
    return this.http.put<{ message: string; financial_year: FinancialYearItem }>(
      `${this.apiUrl}/${id}`,
      payload
    );
  }

  updateStatus(
    id: number,
    status: FinancialYearStatus,
    syncMasterFunds = false
  ): Observable<{ message: string; financial_year: FinancialYearItem }> {
    return this.http.patch<{ message: string; financial_year: FinancialYearItem }>(
      `${this.apiUrl}/${id}/status`,
      { status, sync_master_funds: syncMasterFunds }
    );
  }

  setCurrent(id: number): Observable<{ message: string; financial_year: FinancialYearItem }> {
    return this.http.post<{ message: string; financial_year: FinancialYearItem }>(
      `${this.apiUrl}/${id}/current`,
      {}
    );
  }

  deleteYear(id: number): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(`${this.apiUrl}/${id}`);
  }
}
