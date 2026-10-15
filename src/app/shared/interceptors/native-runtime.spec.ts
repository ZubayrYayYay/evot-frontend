import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { nativeApiInterceptor, nativeRuntime } from '../../../../native/runtime';

describe('Unified frontend platform transport', () => {
  beforeEach(() => TestBed.configureTestingModule({providers:[provideHttpClient(withInterceptors([nativeApiInterceptor])),provideHttpClientTesting()]}));
  afterEach(() => {TestBed.inject(HttpTestingController).verify();nativeRuntime.native=false;nativeRuntime.token=null;localStorage.removeItem('evot-api-url');});
  it('keeps browser API requests relative without adding native credentials', () => {
    nativeRuntime.native=false; nativeRuntime.token='native-only';
    TestBed.inject(HttpClient).get('/api/profile').subscribe();
    const request=TestBed.inject(HttpTestingController).expectOne('/api/profile');
    expect(request.request.headers.has('Authorization')).toBe(false);request.flush({});
  });
  it('sends native API requests to the configured backend with Bearer authentication', () => {
    nativeRuntime.native=true;nativeRuntime.apiUrl='https://api.example.test';nativeRuntime.token='native-only';
    TestBed.inject(HttpClient).get('/api/profile').subscribe();
    const request=TestBed.inject(HttpTestingController).expectOne('https://api.example.test/api/profile');
    expect(request.request.headers.get('Authorization')).toBe('Bearer native-only');expect(request.request.withCredentials).toBe(false);request.flush({});
  });
  it('never attaches the native token to unrelated URLs', () => {
    nativeRuntime.native=true;nativeRuntime.token='native-only';
    TestBed.inject(HttpClient).get('https://example.test/asset').subscribe();
    const request=TestBed.inject(HttpTestingController).expectOne('https://example.test/asset');
    expect(request.request.headers.has('Authorization')).toBe(false);request.flush({});
  });
});
