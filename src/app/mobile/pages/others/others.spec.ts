import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthService } from '../../../shared/services/auth.service';
import { Others } from './others';

describe('Others', () => {
  let component: Others;
  let fixture: ComponentFixture<Others>;

  beforeEach(async () => {
    const authMock = {
      user: () => ({
        id: 1,
        name: 'Az Zubayr',
        email: 'zubayryayyay@gmail.com',
        status: 'active',
        role: { id: 1, name: 'Super Admin' },
        sector: { id: 1, name: 'Unit Kewangan' },
        avatar_url: null,
      }),
      canVisit: (link: string) =>
        [
          '/mobile/others/expenditures',
          '/mobile/others/reports',
          '/mobile/others/profile',
          '/mobile/others/settings',
        ].includes(link),
    };

    await TestBed.configureTestingModule({
      imports: [Others],
      providers: [provideRouter([]), { provide: AuthService, useValue: authMock }],
    }).compileComponents();

    fixture = TestBed.createComponent(Others);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('should create with compact profile card and grouped menu', () => {
    expect(component).toBeTruthy();
    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('Az Zubayr');
    expect(text).toContain('Super Admin');
    expect(text).toContain('Budget & Finance');
    expect(text).toContain('Account');
  });
});
