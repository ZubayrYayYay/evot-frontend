import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { MasterFundRecord } from './master-fund.service';

export interface DashboardData {
  fiscal_year: number;
  financial_year_status?: 'active' | 'locked' | 'closed';
  generated_at: string;
  years: number[];
  summary: {
    total_budget: string;
    allocated: string;
    unallocated: string;
    committed: string;
    paid?: string;
    outstanding?: string;
    fund_count: number;
  };
  applications: { pending: number; approved: number; rejected: number };
  funds: MasterFundRecord[];
  recent_applications: {
    id: number;
    reference: string;
    title: string;
    department: string;
    vot_code: string;
    amount: string;
    status: string;
    created_at: string;
  }[];
  monthly_expenditure?: { month: number; amount: string }[];
  top_departments?: {
    sector_id: number;
    shortform: string;
    name: string;
    allocated: string;
    committed: string;
    paid: string;
  }[];
  vot_breakdown?: {
    id: number;
    vot_code: string;
    name: string;
    allocated: string;
    assigned: string;
    committed: string;
    paid: string;
  }[];
}

@Injectable({ providedIn: 'root' })
export class DashboardService {
  private http = inject(HttpClient);
  getDashboard(year: number) {
    return this.http.get<DashboardData>('/api/dashboard', { params: { fiscal_year: year } });
  }
}
