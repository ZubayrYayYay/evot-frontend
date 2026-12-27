import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { AuthService } from '../../../shared/services/auth.service';
import { FundApplication } from './fund-application';

const app = { id: 1, application_number: 'APP-TEST', title: 'Training materials', justification: 'For new staff', requested_amount: '100', status: 'pending' as const, created_at: '2026-10-09T00:00:00Z' };
const pool = { id: 2, amount: '500', spent_amount: '100', remaining_amount: '400', sector: {name: 'Training'}, vot_allocation: {vot_code: 'V21000', name: 'Travel', master_fund: {fiscal_year: 2026}} };
const yearOptions = {
  years: [
    { id: 2, year: 2026, name: 'FY 2026', status: 'active' as const, is_current: true, starts_on: '2026-01-01', ends_on: '2026-12-31' },
  ],
};
describe('Fund application workflow', () => {
  beforeEach(() => TestBed.configureTestingModule({ imports: [FundApplication], providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()] }));
  afterEach(() => TestBed.inject(HttpTestingController).verify({ignoreCancelled: true}));
  function load() {
    TestBed.inject(AuthService).user.set({id: 1, name: 'Admin', email: 'test@example.test', status: 'active', role: {id: 1, name: 'Super Admin'}, sector: null});
    const fixture = TestBed.createComponent(FundApplication); fixture.detectChanges();
    const http = TestBed.inject(HttpTestingController);
    http.expectOne(r => r.url === '/api/auth/sectors').flush([]);
    http.expectOne('/api/financial-years/options').flush(yearOptions);
    http.expectOne(r => r.url === '/api/fund-applications' && r.params.get('fiscal_year') === '2026').flush({applications: [app], total: 12});
    http.expectOne(r => r.url === '/api/sector-allocations' && r.params.get('fiscal_year') === '2026').flush({allocations: [pool], total: 1});
    fixture.detectChanges(); return fixture;
  }
  it('uses verified session roles and requires an explicit decision before review', () => {
    const fixture = load(); const c = fixture.componentInstance;
    expect(c.canReview).toBe(true); expect(fixture.nativeElement.textContent).toContain('Awaiting review');
    c.selected.set(app); c.onSubmitReview();
    TestBed.inject(HttpTestingController).expectNone(r => r.method === 'PUT');
    expect(c.reviewForm.controls.status.touched).toBe(true);
  });
  it('blocks requests above the selected budget and retains form values after a failed submission', () => {
    const c = load().componentInstance; const http = TestBed.inject(HttpTestingController);
    c.applicationForm.setValue({sector_allocation_id: '2', title: 'Training materials', requested_amount: '401', justification: 'Keep this explanation'});
    c.onSubmitApplication(); http.expectNone(r => r.method === 'POST');
    expect(c.amountProblem).toContain('exceeds');
    c.applicationForm.controls.requested_amount.setValue('100.50');
    c.onSubmitApplication(); c.onSubmitApplication();
    const save = http.expectOne(r => r.method === 'POST');
    expect((save.request.body as FormData).get('requested_amount')).toBe('100.50');
    save.flush({errors: {title: ['Please use a clearer title.']}}, {status: 422, statusText: 'Invalid'});
    expect(c.formError()).toContain('clearer title'); expect(c.applicationForm.controls.justification.value).toBe('Keep this explanation'); expect(c.saving()).toBe(false);
  });
  it('validates attachments and clears invalid or removed selections', () => {
    const c = load().componentInstance;
    c.onFileChange({target: {files: [new File(['hello'], 'unsafe.exe')]}} as unknown as Event);
    expect(c.fileError()).toContain('5 MB'); expect(c.selectedFile()).toBeNull();
    c.onFileChange({target: {files: [new File(['test'], 'quote.pdf', {type: 'application/pdf'})]}} as unknown as Event);
    expect(c.selectedFile()?.name).toBe('quote.pdf'); expect(c.fileError()).toBe('');
    c.removeFile(); expect(c.selectedFile()).toBeNull();
  });
  it('shows failed reviews in the dialog and prevents a repeated in-flight decision', () => {
    const c = load().componentInstance;
    c.selected.set(app); c.reviewForm.setValue({status: 'approved', reviewer_remarks: 'Reviewed'});
    c.onSubmitReview(); c.onSubmitReview();
    TestBed.inject(HttpTestingController).expectOne(r => r.method === 'PUT').flush({error: 'This application has already been reviewed.'}, {status: 422, statusText: 'Invalid'});
    expect(c.reviewError()).toContain('already been reviewed'); expect(c.reviewing()).toBe(false); expect(c.reviewForm.controls.reviewer_remarks.value).toBe('Reviewed');
  });
  it('paginates results and resets the page when the status changes', () => {
    const c = load().componentInstance; const http = TestBed.inject(HttpTestingController);
    c.changePage(2); http.expectOne(r => r.params.get('page') === '2').flush({applications: [app], total: 12});
    c.changeStatus('approved'); http.expectOne(r => r.params.get('page') === '1' && r.params.get('status') === 'approved').flush({applications: [], total: 0});
    expect(c.page()).toBe(1);
  });
  it('shows a retryable loading failure instead of a false empty state', () => {
    const fixture = TestBed.createComponent(FundApplication); fixture.detectChanges(); const http = TestBed.inject(HttpTestingController);
    http.expectOne(r => r.url === '/api/auth/sectors').flush([]);
    http.expectOne('/api/financial-years/options').flush(yearOptions);
    http.expectOne(r => r.url === '/api/fund-applications').flush({}, {status: 503, statusText: 'Unavailable'});
    http.expectNone(r => r.url === '/api/sector-allocations'); fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Could not load applications');
    expect(fixture.nativeElement.textContent).not.toContain('No applications yet');
  });
});
