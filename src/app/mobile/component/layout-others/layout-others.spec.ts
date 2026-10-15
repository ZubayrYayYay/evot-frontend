import { ComponentFixture, TestBed } from '@angular/core/testing';

import { LayoutOthers } from './layout-others';

describe('LayoutOthers', () => {
  let component: LayoutOthers;
  let fixture: ComponentFixture<LayoutOthers>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LayoutOthers],
    }).compileComponents();

    fixture = TestBed.createComponent(LayoutOthers);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
