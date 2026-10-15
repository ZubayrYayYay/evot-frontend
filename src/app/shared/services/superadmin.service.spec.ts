import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { SuperadminService } from './superadmin.service';

describe('SuperadminService', () => {
  it('initializes CSRF before sending initial administrator credentials', () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const http = TestBed.inject(HttpTestingController);
    const input = { name: 'Test Admin', email: 'admin@example.test', password: 'test-only-password', password_confirmation: 'test-only-password' };
    TestBed.inject(SuperadminService).createSuperAdmin(input).subscribe();
    http.expectNone('/api/auth/create-super-admin');
    http.expectOne('/sanctum/csrf-cookie').flush(null);
    const request = http.expectOne('/api/auth/create-super-admin');
    expect(request.request.body).toEqual(input);
    expect(request.request.headers.has('Authorization')).toBe(false);
    request.flush({ message: 'Created' });
    http.verify();
  });
});
