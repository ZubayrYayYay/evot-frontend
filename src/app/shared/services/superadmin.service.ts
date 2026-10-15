import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { switchMap } from 'rxjs';

export interface InitialAdminInput {
  name: string;
  email: string;
  password: string;
  password_confirmation: string;
}

@Injectable({ providedIn: 'root' })
export class SuperadminService {
  private http = inject(HttpClient);

  checkSuperAdmin() {
    return this.http.get<{ exists: boolean }>('/api/auth/check-super-admin');
  }

  createSuperAdmin(data: InitialAdminInput) {
    return this.http.get('/sanctum/csrf-cookie').pipe(
      switchMap(() => this.http.post<{ message: string }>('/api/auth/create-super-admin', data)),
    );
  }
}
