import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { Reports } from './reports';
import { ReportDownload } from '../../../shared/services/report-download.service';
const data = {
  fiscal_year: 2026,
  activity_year: 2026,
  quarter: 2,
  vots: [],
  transfers: [],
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
    http.expectOne('/api/financial-years/options').flush({
      years: [
        { id: 2, year: 2026, name: 'FY 2026', status: 'active', is_current: true, starts_on: '2026-01-01', ends_on: '2026-12-31' },
      ],
    });
    http.expectOne((r) => r.url === '/api/financial-reports/allocations' && r.params.get('fiscal_year') === '2026').flush(data);
    const c = f.componentInstance;
    await Promise.resolve();
    c.quarter = '2';
    void c.load();
    http
      .expectOne((r) => r.url === '/api/financial-reports/allocations' && r.params.get('quarter') === '2')
      .flush(data);
    await Promise.resolve();
    const save = vi.spyOn(TestBed.inject(ReportDownload), 'save').mockResolvedValue();
    const pending = c.export('csv');
    const blob = new Blob(['csv']);
    http
      .expectOne((r) => r.url.endsWith('/allocations/csv') && r.params.get('quarter') === '2')
      .flush(blob);
    await pending;
    expect(save).toHaveBeenCalledWith(blob, expect.stringContaining('-Q2-allocations.csv'));
    expect(c.exporting()).toBe(false);
  });
  it('clears stale figures on report failure and allows retry', async () => {
    const c = TestBed.createComponent(Reports).componentInstance;
    http.expectOne('/api/financial-years/options').flush({
      years: [
        { id: 2, year: 2026, name: 'FY 2026', status: 'active', is_current: true, starts_on: '2026-01-01', ends_on: '2026-12-31' },
      ],
    });
    http.expectOne((r) => r.url === '/api/financial-reports/allocations' && r.params.get('fiscal_year') === '2026').flush(data);
    await Promise.resolve();
    void c.load();
    http
      .expectOne((r) => r.url === '/api/financial-reports/allocations')
      .flush({}, { status: 503, statusText: 'Unavailable' });
    await Promise.resolve();
    expect(c.data()).toBeNull();
    expect(c.error()).toContain('Could not load');
    await Promise.resolve();
    void c.load();
    http.expectOne((r) => r.url === '/api/financial-reports/allocations').flush(data);
    expect(c.error()).toBe('');
  });
});
