import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class UserService {
  private http = inject(HttpClient);
  private apiUrl = '/api/user';

  private getHeaders() {
    return {
      headers: {
        
      }
    };
  }

  getUsers(limit: number = 10): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/`, { params: { limit }, ...this.getHeaders() });
  }

  getUserById(id: number): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/${id}`, this.getHeaders());
  }

  getLookupDependencies(): Observable<{ roles: any[], sectors: any[] }> {
    return this.http.get<{ roles: any[], sectors: any[] }>(`${this.apiUrl}/lookup-dependencies`, this.getHeaders());
  }

  createUser(userData: any): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/`, userData, this.getHeaders());
  }

  updateUser(id: number, userData: any): Observable<any> {
    return this.http.put<any>(`${this.apiUrl}/${id}`, userData, this.getHeaders());
  }

  deleteUser(id: number): Observable<any> {
    return this.http.delete<any>(`${this.apiUrl}/${id}`, this.getHeaders());
  }
}