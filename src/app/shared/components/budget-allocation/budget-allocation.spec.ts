import { AuthService } from '../../services/auth.service';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { of } from 'rxjs';
import { BudgetAllocation } from './budget-allocation';

const parent = {id: 1, code: 'MF', name: 'Test fund', fiscal_year: 2026, remaining_balance: '200.00'};
const row = {id: 5, master_fund_id: 1, vot_code: 'V21000', name: 'Travel', amount: '300', allocated_to_sectors: '100', remaining_for_sectors: '200', master_fund: parent, sector_allocations_count: 1};
const yearOptions = {
  years: [
    { id: 2, year: 2026, name: 'FY 2026', status: 'active' as const, is_current: true, starts_on: '2026-01-01', ends_on: '2026-12-31' },
    { id: 1, year: 2025, name: 'FY 2025', status: 'closed' as const, is_current: false, starts_on: '2025-01-01', ends_on: '2025-12-31' },
  ],
};

describe('Allocation workflow', () => {
  beforeEach(() => TestBed.configureTestingModule({ imports: [BudgetAllocation], providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting(), {provide: ActivatedRoute, useValue: {queryParamMap: of(convertToParamMap({preselected_vot_id: '5'}))}}] }));
  beforeEach(()=>TestBed.inject(AuthService).user.set({id:1,name:'Admin',email:'admin@example.test',status:'active',role:{id:1,name:'Super Admin'},sector:null}));
  afterEach(() => { TestBed.inject(HttpTestingController).verify({ignoreCancelled: true}); vi.useRealTimers(); });
  function flushYears(http: HttpTestingController) {
    http.expectOne('/api/financial-years/options').flush(yearOptions);
  }
  function load() {
    const fixture = TestBed.createComponent(BudgetAllocation); fixture.detectChanges();
    const http = TestBed.inject(HttpTestingController);
    flushYears(http);
    http.expectOne(r => r.url === '/api/vot-allocations' && r.params.get('fiscal_year') === '2026').flush({allocations: [row], total: 11});
    http.expectOne(r => r.url === '/api/master-funds' && r.params.get('fiscal_year') === '2026').flush({funds: [parent], total: 1});
    fixture.detectChanges(); return fixture;
  }
  it('loads every selector page instead of silently truncating available master funds', () => {
    const fixture = TestBed.createComponent(BudgetAllocation); fixture.detectChanges();
    const http = TestBed.inject(HttpTestingController);
    flushYears(http);
    http.expectOne(r => r.url === '/api/vot-allocations' && r.params.get('fiscal_year') === '2026').flush({allocations: [], total: 0});
    http.expectOne(r => r.url === '/api/master-funds' && r.params.get('page') === '1').flush({funds: [parent], total: 2});
    http.expectOne(r => r.url === '/api/master-funds' && r.params.get('page') === '2').flush({funds: [{...parent, id: 2}], total: 2});
    expect(fixture.componentInstance.parents().length).toBe(2);
  });
  it('preserves the selected VOT when opening department allocations', () => {
    const fixture = TestBed.createComponent(BudgetAllocation); fixture.componentRef.setInput('kind', 'sector'); fixture.detectChanges();
    const http = TestBed.inject(HttpTestingController);
    flushYears(http);
    http.expectOne('/api/auth/sectors').flush([]);
    http.expectOne(r => r.url === '/api/sector-allocations' && r.params.get('vot_allocation_id') === '5' && r.params.get('fiscal_year') === '2026').flush({allocations: [], total: 0});
    http.expectOne(r => r.url === '/api/vot-allocations' && r.params.get('fiscal_year') === '2026').flush({allocations: [row], total: 1});
    http.expectOne('/api/sectors/all').flush([{id: 1, name: 'Department'}]);
    expect(fixture.componentInstance.filter()).toBe('5');
    expect(fixture.componentInstance.year()).toBe('2026');
    fixture.detectChanges();
    const selects = fixture.nativeElement.querySelectorAll('.filters select');
    expect(selects[0].value).toBe('2026');
    expect(selects[1].value).toBe('5');
  });
  it('uses the original allocation in edit limits and blocks over-budget saves', () => {
    const c = load().componentInstance;
    c.editing.set(c.rows()[0]); c.form.patchValue({parent_id: '1', code: 'V21000', name: 'Travel', amount: '501'});
    expect(c.maximum).toBe(500); expect(c.minimum).toBe(100);
    c.save(); TestBed.inject(HttpTestingController).expectNone(r => r.method === 'PUT');
    expect(c.amountProblem).toContain('exceeds'); expect(c.canDelete(c.rows()[0])).toBe(false);
  });
  it('prevents duplicate saves and retains entries on server validation failure', () => {
    const c = load().componentInstance;
    c.form.setValue({parent_id: '1', sector_id: '', code: 'V22000', name: 'Equipment', amount: '100', notes: 'Keep this'});
    c.save(); c.save();
    TestBed.inject(HttpTestingController).expectOne(r => r.method === 'POST').flush({errors: {vot_code: ['This VOT already exists.']}}, {status: 422, statusText: 'Invalid'});
    expect(c.formError()).toContain('already exists'); expect(c.form.controls.notes.value).toBe('Keep this'); expect(c.saving()).toBe(false);
  });
  it('cancels stale search responses and resets pagination when filtering', async () => {
    vi.useFakeTimers(); const c = load().componentInstance; const http = TestBed.inject(HttpTestingController);
    c.changePage(2); const old = http.expectOne(r => r.params.get('page') === '2');
    c.search.setValue('Travel'); await vi.advanceTimersByTimeAsync(301);
    expect(old.cancelled).toBe(true);
    http.expectOne(r => r.params.get('page') === '1' && r.params.get('search') === 'Travel').flush({allocations: [], total: 0});
  });
  it('loads only safe filter choices for a read-only VOT role',()=>{
    TestBed.inject(AuthService).user.set({id:2,name:'Viewer',email:'viewer@example.test',status:'active',role:{id:2,name:'Viewer'},sector:null,permissions:['view_vot_allocation']});
    const f=TestBed.createComponent(BudgetAllocation);f.detectChanges();const http=TestBed.inject(HttpTestingController);
    flushYears(http);
    http.expectOne(r=>r.url==='/api/vot-allocations' && r.params.get('fiscal_year')==='2026').flush({allocations:[],total:0});
    http.expectOne(r=>r.url==='/api/vot-allocations/sources' && r.params.get('fiscal_year')==='2026').flush([parent]);
    http.expectNone(r=>r.url==='/api/master-funds');f.detectChanges();
    expect(f.nativeElement.textContent).not.toContain('+ Add VOT allocation');
  });
});
