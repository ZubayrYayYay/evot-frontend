import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { Reports } from './reports';
import { ReportDownload } from '../../../shared/services/report-download.service';
const data = {
  rows: [
    {
      id: 1,
      sector_id: 2,
      department: 'IT',
      vot_allocation_id: 3,
      vot_code: '24000',
      master_fund_id: 4,
      fund: 'Main',
    },
  ],
  totals: {
    allocated: '100.00',
    paid: '25.00',
    outstanding: '10.00',
    available: '65.00',
    balance: '75.00',
    percentage: '25.00',
    reconciliation_difference: '0.00',
  },
  monthly: [],
  generated_at: '2026-10-09T00:00:00Z',
};
describe('Reports', () => {
  let http: HttpTestingController;
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [Reports],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());
  it('loads filtered reports and exports the same filter selection', async () => {
    const f = TestBed.createComponent(Reports);
    http.expectOne((r) => r.url === '/api/financial-reports').flush(data);
    const c = f.componentInstance;
    c.sector = '2';
    c.load();
    http
      .expectOne((r) => r.url === '/api/financial-reports' && r.params.get('sector_id') === '2')
      .flush(data);
    const save = vi.spyOn(TestBed.inject(ReportDownload), 'save').mockResolvedValue();
    const pending = c.export('excel');
    const blob = new Blob(['xlsx']);
    http
      .expectOne((r) => r.url.endsWith('/excel') && r.params.get('sector_id') === '2')
      .flush(blob);
    await pending;
    expect(save).toHaveBeenCalledWith(blob, expect.stringContaining('.xlsx'));
    expect(c.exporting()).toBe(false);
  });
  it('clears stale figures on report failure and allows retry', () => {
    const c = TestBed.createComponent(Reports).componentInstance;
    http.expectOne((r) => r.url === '/api/financial-reports').flush(data);
    c.load();
    http
      .expectOne((r) => r.url === '/api/financial-reports')
      .flush({}, { status: 503, statusText: 'Unavailable' });
    expect(c.data()).toBeNull();
    expect(c.error()).toContain('Could not load');
    c.load();
    http.expectOne((r) => r.url === '/api/financial-reports').flush(data);
    expect(c.error()).toBe('');
  });
});
