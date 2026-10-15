import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { Dashboard } from './dashboard';

const data = { fiscal_year: 2026, generated_at: '2026-10-09T00:00:00Z', years: [2026], summary: {total_budget:'0.00',allocated:'0.00',unallocated:'0.00',committed:'0.00',fund_count:0}, applications: {pending:0,approved:0,rejected:0}, funds: [], recent_applications: [] };
describe('Dashboard', () => {
  beforeEach(() => TestBed.configureTestingModule({ imports:[Dashboard], providers:[provideRouter([]),provideHttpClient(),provideHttpClientTesting()] }));
  afterEach(() => TestBed.inject(HttpTestingController).verify());
  it('shows an empty year without sample financial figures', () => {
    const fixture = TestBed.createComponent(Dashboard); fixture.detectChanges();
    TestBed.inject(HttpTestingController).expectOne(request => request.url === '/api/dashboard').flush(data);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('No funds for');
    expect(fixture.nativeElement.textContent).not.toContain('500,000');
  });
  it('requests the selected fiscal year and reports an access denial', () => {
    const fixture = TestBed.createComponent(Dashboard); fixture.detectChanges();
    const http = TestBed.inject(HttpTestingController);
    http.expectOne(request => request.url === '/api/dashboard').flush(data);
    fixture.componentInstance.changeYear('2025');
    http.expectOne(request => request.params.get('fiscal_year') === '2025').flush({}, {status:403,statusText:'Forbidden'});
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('do not have access');
  });
});
