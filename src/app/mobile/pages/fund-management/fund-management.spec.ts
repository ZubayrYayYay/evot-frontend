import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FundManagement } from './fund-management';

describe('FundManagement', () => {
  let component: FundManagement;
  let fixture: ComponentFixture<FundManagement>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FundManagement],
    }).compileComponents();

    fixture = TestBed.createComponent(FundManagement);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
