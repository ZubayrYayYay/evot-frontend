import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';

import { MasterFund } from './master-fund';

describe('MasterFund', () => {
  let component: MasterFund;
  let fixture: ComponentFixture<MasterFund>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MasterFund],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(MasterFund);
    component = fixture.componentInstance;
    fixture.detectChanges();
    const http = TestBed.inject(HttpTestingController);
    http.expectOne('/api/financial-years/options').flush({
      years: [
        { id: 1, year: 2026, name: 'FY 2026', status: 'active', is_current: true, starts_on: '2026-01-01', ends_on: '2026-12-31' },
      ],
    });
    http.expectOne(req => req.url === '/api/master-funds' && req.params.get('fiscal_year') === '2026').flush({
      funds: [],
      total: 0,
      page: 1,
      limit: 100,
      years: [2026],
      summary: { total_budget: '0.00', allocated: '0.00', unallocated: '0.00' },
    });
    await fixture.whenStable();
  });

  afterEach(() => {
    TestBed.inject(HttpTestingController).verify();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
    expect(component.selectedYear).toBe('2026');
    expect(component.fundForm.value.fiscal_year).toBe(2026);
  });
});
