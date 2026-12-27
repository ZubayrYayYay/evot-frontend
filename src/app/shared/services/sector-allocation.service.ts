import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class SectorAllocationService {
  private http = inject(HttpClient);
  private apiUrl = '/api/sector-allocations';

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

  getSectorAllocations(
    page: number = 1,
    limit: number = 10,
    search: string = '',
    votAllocationId: string = '',
    sectorId: string = '',
    fiscalYear: string = '',
  ): Observable<any> {
    let params = new HttpParams().set('page', page.toString()).set('limit', limit.toString());
    if (search) params = params.set('search', search);
    if (votAllocationId) params = params.set('vot_allocation_id', votAllocationId);
    if (sectorId) params = params.set('sector_id', sectorId);
    if (fiscalYear) params = params.set('fiscal_year', fiscalYear);

    return this.http.get<any>(this.apiUrl, { params, ...this.getHeaders() });
  }

  createSectorAllocation(payload: any): Observable<any> {
    return this.http.post<any>(this.apiUrl, payload, this.getHeaders());
  }

  updateSectorAllocation(id: number, payload: any): Observable<any> {
    return this.http.put<any>(`${this.apiUrl}/${id}`, payload, this.getHeaders());
  }

  deleteSectorAllocation(id: number): Observable<any> {
    return this.http.delete<any>(`${this.apiUrl}/${id}`, this.getHeaders());
  }

  getSectorAllocationReport(id: number): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/${id}/report`, this.getHeaders());
  }
}