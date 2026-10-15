import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';

export interface MasterFundRecord {
  id: number; code: string; name: string; source: string; fiscal_year: number;
  total_amount: string; allocated_amount: string; remaining_balance: string;
  status: 'active' | 'closed' | 'depleted'; description: string | null; vot_allocations_count?: number;
}
export interface FundSummary { total_budget: string; allocated: string; unallocated: string; }
export interface FundListResponse {
  funds: MasterFundRecord[]; total: number; page: number; limit: number; years: number[]; summary: FundSummary;
}
export interface MasterFundInput {
  code: string; name: string; source: string; total_amount: string | number;
  fiscal_year: number; description: string | null; status: string;
}

@Injectable({ providedIn: 'root' })
export class MasterFundService {
  private http = inject(HttpClient);
  private apiUrl = '/api/master-funds';

  getFunds(page = 1, limit = 10, search = '', year = '', status = '') {
    let params = new HttpParams().set('page', page).set('limit', limit);
    if (search) params = params.set('search', search);
    if (year) params = params.set('fiscal_year', year);
    if (status) params = params.set('status', status);
    return this.http.get<FundListResponse>(this.apiUrl, { params });
  }
  createFund(payload: MasterFundInput) { return this.http.post(this.apiUrl, payload); }
  updateFund(id: number, payload: MasterFundInput) { return this.http.put(`${this.apiUrl}/${id}`, payload); }
  deleteFund(id: number) { return this.http.delete<{ message: string }>(`${this.apiUrl}/${id}`); }
}
