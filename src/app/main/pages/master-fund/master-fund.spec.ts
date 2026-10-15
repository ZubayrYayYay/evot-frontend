import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { MasterFund } from './master-fund';

const fund = { id: 1, name: 'Operating budget', code: 'MF-2026', source: 'Synthetic grant', fiscal_year: 2026, total_amount: '1000.00', allocated_amount: '300.00', remaining_balance: '700.00', status: 'active' as const, description: null, vot_allocations_count: 1 };
const response = { funds: [fund], total: 22, page: 1, limit: 10, years: [2026], summary: {total_budget: '22000.00', allocated: '6600.00', unallocated: '15400.00'} };

describe('MasterFund', () => {
  beforeEach(() => TestBed.configureTestingModule({ imports: [MasterFund], providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()] }));
  afterEach(() => { TestBed.inject(HttpTestingController).verify({ ignoreCancelled: true }); vi.useRealTimers(); });
  function load() {
    const fixture = TestBed.createComponent(MasterFund);
    fixture.detectChanges();
    TestBed.inject(HttpTestingController).expectOne(request => request.url === '/api/master-funds').flush(response);
    fixture.detectChanges();
    return fixture;
  }
  it('displays server-wide filtered totals rather than totals for the visible page', () => {
    const fixture = load();
    expect(fixture.nativeElement.textContent).toContain('22,000.00');
    expect(fixture.nativeElement.textContent).toContain('all 22 matching funds');
    expect(fixture.componentInstance.totalPages).toBe(3);
    expect(fixture.componentInstance.canDelete(fund)).toBe(false);
  });
  it('debounces search and cancels superseded requests', async () => {
    vi.useFakeTimers();
    const fixture = load();
    const http = TestBed.inject(HttpTestingController);
    fixture.componentInstance.search.setValue('O');
    fixture.componentInstance.search.setValue('Operating');
    http.expectNone(request => request.url === '/api/master-funds');
    await vi.advanceTimersByTimeAsync(301);
    const search = http.expectOne(request => request.params.get('search') === 'Operating');
    fixture.componentInstance.changeYear('2025');
    expect(search.cancelled).toBe(true);
    http.expectOne(request => request.params.get('fiscal_year') === '2025').flush({ ...response, funds: [] });
    expect(fixture.componentInstance.funds).toEqual([]);
  });
  it('keeps form values and shows field validation errors when saving fails', () => {
    const fixture = load();
    const component = fixture.componentInstance;
    component.fundForm.setValue({ code: 'DUPLICATE', name: 'Test', source: 'Grant', total_amount: '100.00', fiscal_year: 2026, description: '', status: 'active' });
    component.onSubmit();
    component.onSubmit();
    const http = TestBed.inject(HttpTestingController);
    const save = http.expectOne(request => request.method === 'POST');
    save.flush({errors: {code: ['This fund code is already in use.']}}, {status: 422, statusText: 'Invalid'});
    expect(component.formError()).toContain('already in use');
    expect(component.fundForm.controls.code.value).toBe('DUPLICATE');
    expect(component.saving()).toBe(false);
  });
  it('shows a connection error instead of an empty budget when loading fails', () => {
    const fixture = TestBed.createComponent(MasterFund);
    fixture.detectChanges();
    TestBed.inject(HttpTestingController).expectOne(request => request.url === '/api/master-funds').flush({}, {status: 503, statusText: 'Unavailable'});
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Could not load funds');
    expect(fixture.nativeElement.textContent).not.toContain('Start with your first fund');
  });
});
