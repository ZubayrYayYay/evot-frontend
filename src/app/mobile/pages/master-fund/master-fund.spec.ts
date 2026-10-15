import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MasterFund } from './master-fund';

describe('MasterFund', () => {
  let component: MasterFund;
  let fixture: ComponentFixture<MasterFund>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MasterFund],
    }).compileComponents();

    fixture = TestBed.createComponent(MasterFund);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
