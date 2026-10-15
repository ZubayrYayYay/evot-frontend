import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { Expenditures } from './expenditures';
describe('Expenditures', () => {
  let http: HttpTestingController;
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [Expenditures],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());
  it('prevents duplicate in-flight saves and retains data for safe retry', () => {
    const c = TestBed.createComponent(Expenditures).componentInstance;
    http.expectOne((r) => r.url === '/api/expenditures').flush({ entries: [], total: 0 });
    http.expectOne((r) => r.url.endsWith('/options')).flush({ allocations: [], applications: [] });
    c.draft = {
      request_id: 'test-id',
      activity: 'Retain me',
      lines: [{ sector_allocation_id: '1', fund_application_id: '2', amount: '40.00' }],
    };
    c.save();
    c.save();
    const req = http.expectOne('/api/expenditures');
    expect(req.request.body.lines[0].fund_application_id).toBe(2);
    req.flush({ errors: { amount: ['Over budget'] } }, { status: 422, statusText: 'Invalid' });
    expect(c.formError()).toBe('Over budget');
    expect(c.draft.activity).toBe('Retain me');
    c.save();
    const retry = http.expectOne('/api/expenditures');
    expect(retry.request.body.request_id).toBe('test-id');
    retry.flush({}, { status: 503, statusText: 'Unavailable' });
  });
});
