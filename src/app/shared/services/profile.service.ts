import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class ProfileService {
  private http = inject(HttpClient);
  private apiUrl = '/api/profile';

  private getHeaders() {
    return {
      headers: {  }
    };
  }

  getProfile(): Observable<any> {
    return this.http.get<any>(this.apiUrl, this.getHeaders());
  }

  updateProfile(payload: { name: string; email: string }): Observable<any> {
    return this.http.put<any>(this.apiUrl, payload, this.getHeaders());
  }

  updatePassword(payload: any): Observable<any> {
    return this.http.put<any>(`${this.apiUrl}/password`, payload, this.getHeaders());
  }
}