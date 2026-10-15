import { ComponentFixture, TestBed } from '@angular/core/testing';

import { HeaderOthers } from './header-others';

describe('HeaderOthers', () => {
  let component: HeaderOthers;
  let fixture: ComponentFixture<HeaderOthers>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HeaderOthers],
    }).compileComponents();

    fixture = TestBed.createComponent(HeaderOthers);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
