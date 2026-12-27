import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class VotAllocationService {
  private http = inject(HttpClient);
  private apiUrl = '/api/vot-allocations';

  getSourceOptions(fiscalYear: string = ''): Observable<any[]> {
    let params = new HttpParams();
    if (fiscalYear) params = params.set('fiscal_year', fiscalYear);
    return this.http.get<any[]>(this.apiUrl + '/sources', { params });
  }

  private getHeaders() {
    return {
      headers: {  }
    };
  }

  getVotAllocations(page: number = 1, limit: number = 10, search: string = '', masterFundId: string = '', fiscalYear: string = ''): Observable<any> {
    let params = new HttpParams().set('page', page.toString()).set('limit', limit.toString());
    if (search) params = params.set('search', search);
    if (masterFundId) params = params.set('master_fund_id', masterFundId);
    if (fiscalYear) params = params.set('fiscal_year', fiscalYear);

    return this.http.get<any>(this.apiUrl, { params, ...this.getHeaders() });
  }

  createVot(payload: any): Observable<any> {
    return this.http.post<any>(this.apiUrl, payload, this.getHeaders());
  }

  updateVot(id: number, payload: any): Observable<any> {
    return this.http.put<any>(`${`/api/vot-allocations`}/${id}`, payload, this.getHeaders());
  }

  deleteVot(id: number): Observable<any> {
    return this.http.delete<any>(`${`/api/vot-allocations`}/${id}`, this.getHeaders());
  }

  getVotReport(id: number): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/${id}/report`, this.getHeaders());
  }
}