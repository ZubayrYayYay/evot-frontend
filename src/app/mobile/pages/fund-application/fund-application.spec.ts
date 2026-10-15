import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FundApplication } from './fund-application';

describe('FundApplication', () => {
  let component: FundApplication;
  let fixture: ComponentFixture<FundApplication>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FundApplication],
    }).compileComponents();

    fixture = TestBed.createComponent(FundApplication);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
