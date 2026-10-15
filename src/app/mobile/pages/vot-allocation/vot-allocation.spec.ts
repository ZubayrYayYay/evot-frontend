import { ComponentFixture, TestBed } from '@angular/core/testing';

import { VotAllocation } from './vot-allocation';

describe('VotAllocation', () => {
  let component: VotAllocation;
  let fixture: ComponentFixture<VotAllocation>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [VotAllocation],
    }).compileComponents();

    fixture = TestBed.createComponent(VotAllocation);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
