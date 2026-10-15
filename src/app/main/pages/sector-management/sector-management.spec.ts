import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SectorManagement } from './sector-management';

describe('SectorManagement', () => {
  let component: SectorManagement;
  let fixture: ComponentFixture<SectorManagement>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SectorManagement],
    }).compileComponents();

    fixture = TestBed.createComponent(SectorManagement);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
