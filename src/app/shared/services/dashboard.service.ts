import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { MasterFundRecord } from './master-fund.service';

export interface DashboardData {
  fiscal_year: number;
  generated_at: string;
  years: number[];
  summary: { total_budget: string; allocated: string; unallocated: string; committed: string; fund_count: number };
  applications: { pending: number; approved: number; rejected: number };
  funds: MasterFundRecord[];
  recent_applications: { id: number; reference: string; title: string; department: string; vot_code: string; amount: string; status: string; created_at: string }[];
}

@Injectable({ providedIn: 'root' })
export class DashboardService {
  private http = inject(HttpClient);
  getDashboard(year: number) {
    return this.http.get<DashboardData>('/api/dashboard', { params: { fiscal_year: year } });
  }
}
