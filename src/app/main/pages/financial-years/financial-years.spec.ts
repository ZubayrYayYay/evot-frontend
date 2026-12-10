import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { FinancialYears } from './financial-years';
import { AuthService } from '../../../shared/services/auth.service';
import { I18n } from '../../../shared/i18n/i18n';

describe('FinancialYears', () => {
  let fixture: ComponentFixture<FinancialYears>;
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    const authMock = {
      hasPermission: (code: string) =>
        ['view_financial_year', 'create_financial_year', 'update_financial_year'].includes(code),
      user: () => ({ id: 1, name: 'Finance Admin', permissions: ['view_financial_year', 'create_financial_year', 'update_financial_year'] }),
    };

    await TestBed.configureTestingModule({
      imports: [FinancialYears],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: authMock },
        I18n,
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(FinancialYears);
    httpMock = TestBed.inject(HttpTestingController);
    fixture.detectChanges();

    const req = httpMock.expectOne('/api/financial-years');
    req.flush({
      years: [
        {
          id: 1,
          year: 2026,
          name: 'FY 2026',
          status: 'active',
          is_current: true,
          starts_on: '2026-01-01',
          ends_on: '2026-12-31',
          notes: 'Current cycle',
          locked_at: null,
          locked_by_name: null,
          closed_at: null,
          closed_by_name: null,
          master_fund_count: 3,
          master_fund_budget: '1500000.00',
          vot_allocated: '1100000.00',
          sector_allocated: '900000.00',
          committed_amount: '450000.00',
          paid_amount: '300000.00',
        },
      ],
      summary: {
        total_years: 1,
        active_years: 1,
        locked_years: 0,
        closed_years: 0,
        current_year: 2026,
      },
    });
    fixture.detectChanges();
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('renders financial years list and summary', () => {
    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('Financial Years');
    expect(text).toContain('2026');
    expect(text).toContain('Current');
  });

  it('submits status update to lock an active financial year', () => {
    const comp = fixture.componentInstance;
    const fy = comp.years()[0];
    comp.openStatusModal(fy, 'locked');
    comp.confirmStatusChange();

    const patchReq = httpMock.expectOne('/api/financial-years/1/status');
    expect(patchReq.request.method).toBe('PATCH');
    expect(patchReq.request.body).toEqual({ status: 'locked', sync_master_funds: false });
    patchReq.flush({ message: 'Financial year 2026 is now locked.', financial_year: { ...fy, status: 'locked' } });

    const reloadReq = httpMock.expectOne('/api/financial-years');
    reloadReq.flush({
      years: [{ ...fy, status: 'locked' }],
      summary: { total_years: 1, active_years: 0, locked_years: 1, closed_years: 0, current_year: 2026 },
    });
    fixture.detectChanges();

    expect(comp.years()[0].status).toBe('locked');
  });
});
