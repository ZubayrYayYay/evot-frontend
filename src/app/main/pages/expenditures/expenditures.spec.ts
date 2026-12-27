import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { AuthService } from '../../../shared/services/auth.service';
import { Expenditures } from './expenditures';

const mockApp = {
  id: 10,
  application_number: 'APP-2026-0001',
  title: 'Membekal Barang Luak JTMK',
  requested_amount: '6000.00',
  created_at: '2026-02-01T00:00:00Z',
  reviewed_at: '2026-02-02T00:00:00Z',
  user: { id: 3, name: 'Ahmad Syafiq' },
  sector_allocation: {
    id: 1,
    sector: { id: 2, name: 'Jabatan Teknologi Maklumat', shortform: 'JTMK' },
    vot_allocation: {
      id: 3,
      vot_code: '26000',
      name: 'Bahan Mentah',
      master_fund: { id: 1, code: 'ABM-2026-OE', name: 'Peruntukan Mengurus', fiscal_year: 2026, status: 'active' },
    },
  },
  paid_amount: '2000.00',
  remaining_amount: '4000.00',
  percentage: '33.33',
  payment_status: 'partial' as const,
  expenditures: [
    {
      id: 55,
      reference: 'EXP-2026-001',
      paid_on: '2026-03-10',
      activity: 'Fasa 1 bahan luak',
      payee: 'Tekno Maju Sdn Bhd',
      voucher_number: 'PV-2026-0101',
      warrant_number: null,
      lo_number: 'PO260001',
      notes: null,
      amount: '2000.00',
      voided_at: null,
    },
  ],
};

describe('Expenditures page', () => {
  beforeEach(() =>
    TestBed.configureTestingModule({
      imports: [Expenditures],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }),
  );

  afterEach(() => TestBed.inject(HttpTestingController).verify({ ignoreCancelled: true }));

  function loadPage() {
    TestBed.inject(AuthService).user.set({
      id: 1,
      name: 'Admin',
      email: 'admin@pmj.edu.my',
      status: 'active',
      role: { id: 1, name: 'Super Admin' },
      sector: null,
    });
    const fixture = TestBed.createComponent(Expenditures);
    fixture.detectChanges();
    const http = TestBed.inject(HttpTestingController);
    http.expectOne('/api/financial-years/options').flush({
      years: [
        { id: 2, year: 2026, name: 'FY 2026', status: 'active', is_current: true, starts_on: '2026-01-01', ends_on: '2026-12-31' },
      ],
    });
    const reqs = http.match((r) => r.url === '/api/expenditures/applications' && r.params.get('fiscal_year') === '2026');
    expect(reqs.length).toBe(2);
    reqs.forEach((req) =>
      req.flush({
        applications: [mockApp],
        total: 1,
        summary: {
          approved_total: '6000.00',
          paid_total: '2000.00',
          remaining_total: '4000.00',
          application_count: 1,
          fully_paid_count: 0,
          partial_count: 1,
          unpaid_count: 0,
        },
        departments: [{ id: 2, name: 'Jabatan Teknologi Maklumat', shortform: 'JTMK' }],
        years: [2026],
      }),
    );
    fixture.detectChanges();
    return fixture;
  }

  it('renders approved applications and their linked expenditures', () => {
    const fixture = loadPage();
    expect(fixture.nativeElement.textContent).toContain('APP-2026-0001');
    expect(fixture.nativeElement.textContent).toContain('Fasa 1 bahan luak');
    expect(fixture.nativeElement.textContent).toContain('PV-2026-0101');
  });

  it('blocks amounts exceeding remaining balance and submits valid expenditures', () => {
    const fixture = loadPage();
    const c = fixture.componentInstance;
    const http = TestBed.inject(HttpTestingController);

    c.openCreateModal(mockApp);
    c.expenditureForm.patchValue({
      paid_on: '2026-04-01',
      activity: 'Fasa 2 bahan luak',
      payee: 'Tekno Maju Sdn Bhd',
      voucher_number: 'PV-2026-0102',
      amount: '5000.00',
    });
    c.onSaveExpenditure();
    http.expectNone((r) => r.method === 'POST');
    expect(c.amountProblem).toContain('exceeds');

    c.expenditureForm.controls.amount.setValue('4000.00');
    c.onSaveExpenditure();
    const save = http.expectOne((r) => r.method === 'POST' && r.url === '/api/expenditures');
    expect(save.request.body.fund_application_id).toBe(10);
    expect(save.request.body.amount).toBe('4000.00');
    save.flush({ message: 'Expenditure recorded.', entry: { id: 56, reference: 'EXP-2026-002' } });

    http.match((r) => r.url === '/api/expenditures/applications').forEach((r) =>
      r.flush({
        applications: [mockApp],
        total: 1,
        summary: {
          approved_total: '6000.00',
          paid_total: '6000.00',
          remaining_total: '0.00',
          application_count: 1,
          fully_paid_count: 1,
          partial_count: 0,
          unpaid_count: 0,
        },
        departments: [],
        years: [2026],
      }),
    );
    expect(c.success()).toContain('recorded');
  });

  it('edits and voids an expenditure and supports switching to all payment records', () => {
    const fixture = loadPage();
    const c = fixture.componentInstance;
    const http = TestBed.inject(HttpTestingController);

    c.openEditModal(mockApp.expenditures[0], mockApp.id);
    c.expenditureForm.patchValue({ amount: '2500.00' });
    c.onSaveExpenditure();
    const put = http.expectOne((r) => r.method === 'PUT' && r.url === '/api/expenditures/55');
    expect(put.request.body.amount).toBe('2500.00');
    put.flush({ message: 'Expenditure updated.', entry: { id: 55, reference: 'EXP-2026-001' } });
    http.match((r) => r.url === '/api/expenditures/applications').forEach((r) =>
      r.flush({
        applications: [mockApp],
        total: 1,
        summary: {
          approved_total: '6000.00',
          paid_total: '2500.00',
          remaining_total: '3500.00',
          application_count: 1,
          fully_paid_count: 0,
          partial_count: 1,
          unpaid_count: 0,
        },
        departments: [],
        years: [2026],
      }),
    );

    c.openVoidModal({ id: 55, reference: 'EXP-2026-001' });
    c.voidForm.setValue({ reason: 'Pembetulan baucar bayaran' });
    c.onConfirmVoid();
    const voidReq = http.expectOne((r) => r.method === 'POST' && r.url === '/api/expenditures/55/void');
    voidReq.flush({ message: 'Voided', entry: { id: 55 } });
    http.match((r) => r.url === '/api/expenditures/applications').forEach((r) =>
      r.flush({
        applications: [mockApp],
        total: 1,
        summary: {
          approved_total: '6000.00',
          paid_total: '0.00',
          remaining_total: '6000.00',
          application_count: 1,
          fully_paid_count: 0,
          partial_count: 0,
          unpaid_count: 1,
        },
        departments: [],
        years: [2026],
      }),
    );

    c.switchMode('entries');
    const entriesReq = http.expectOne((r) => r.url === '/api/expenditures');
    entriesReq.flush({ entries: [], total: 0 });
    expect(c.viewMode()).toBe('entries');
  });
});
