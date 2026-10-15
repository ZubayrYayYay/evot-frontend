import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Vot } from './vot';

describe('Vot', () => {
  let component: Vot;
  let fixture: ComponentFixture<Vot>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Vot],
    }).compileComponents();

    fixture = TestBed.createComponent(Vot);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
