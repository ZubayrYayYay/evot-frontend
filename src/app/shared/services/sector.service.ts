import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class SectorService {
  private http = inject(HttpClient);
  private apiUrl = '/api/sectors';

  // Include modern Bearer auth interceptors or append option map configurations manually
  private getHeaders() {
    return {
      headers: {
        
      }
    };
  }

  getSectorsAllTrue(): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/all`, this.getHeaders());
  }

  getSectors(page: number = 1, limit: number = 10, search: string = ''): Observable<any> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('limit', limit.toString());

    if (search) {
      params = params.set('search', search);
    }

    return this.http.get<any>(this.apiUrl, { params, ...this.getHeaders() });
  }

  getSectorById(id: number): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/${id}`, this.getHeaders());
  }

  createSector(payload: any): Observable<any> {
    return this.http.post<any>(this.apiUrl, payload, this.getHeaders());
  }

  updateSector(id: number, payload: any): Observable<any> {
    return this.http.put<any>(`${this.apiUrl}/${id}`, payload, this.getHeaders());
  }

  deleteSector(id: number): Observable<any> {
    return this.http.delete<any>(`${this.apiUrl}/${id}`, this.getHeaders());
  }
}