import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class FundApplicationService {
  private http = inject(HttpClient);
  private apiUrl = '/api/fund-applications';

  private getHeaders() {
    return {
      headers: {  }
    };
  }

  getApplications(
    page: number = 1,
    limit: number = 10,
    search: string = '',
    status: string = '',
    sectorId: string = '',
    fiscalYear: string = '',
  ): Observable<any> {
    let params = new HttpParams().set('page', page.toString()).set('limit', limit.toString());
    if (search) params = params.set('search', search);
    if (status) params = params.set('status', status);
    if (sectorId) params = params.set('sector_id', sectorId);
    if (fiscalYear) params = params.set('fiscal_year', fiscalYear);

    return this.http.get<any>(this.apiUrl, { params, ...this.getHeaders() });
  }

  submitApplication(formData: FormData): Observable<any> {
    // Let browser calculate appropriate multipart boundary identifiers automatically
    return this.http.post<any>(this.apiUrl, formData, this.getHeaders());
  }

  reviewApplication(id: number, payload: { status: string; reviewer_remarks: string }): Observable<any> {
    return this.http.put<any>(`${this.apiUrl}/${id}/review`, payload, this.getHeaders());
  }
}