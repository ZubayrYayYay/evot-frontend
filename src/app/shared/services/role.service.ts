import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class RoleService {
  private http = inject(HttpClient);
  private apiUrl = '/api/role'; // Stripped trailing slash for clean route appending

  private getHeaders() {
    return {
      headers: {
        
      }
    };
  }

  getRoles(limit: number = 5): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/`, { params: { limit }, ...this.getHeaders() });
  }

  getRoleById(id: number): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/${id}`, this.getHeaders());
  }

  getPermissions(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/permissions/all`, this.getHeaders());
  }

  createRole(roleData: any): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/`, roleData, this.getHeaders());
  }

  updateRole(id: number, roleData: any): Observable<any> {
    return this.http.put<any>(`${this.apiUrl}/${id}`, roleData, this.getHeaders());
  }

  deleteRole(id: number): Observable<any> {
    return this.http.delete<any>(`${this.apiUrl}/${id}`, this.getHeaders());
  }
}