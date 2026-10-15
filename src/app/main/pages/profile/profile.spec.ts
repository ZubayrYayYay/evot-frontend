import { provideRouter } from '@angular/router';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { Profile } from './profile';
import { AuthService } from '../../../shared/services/auth.service';
const user = {
  id: 1,
  name: 'Person',
  email: 'person@example.test',
  status: 'active',
  role: { id: 1, name: 'Super Admin' },
  sector: null,
  avatar_url: null,
};
describe('Profile', () => {
  beforeEach(() =>
    TestBed.configureTestingModule({
      imports: [Profile],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }),
  );
  afterEach(() => {
    TestBed.inject(HttpTestingController).verify();
    vi.restoreAllMocks();
  });
  function load() {
    const f = TestBed.createComponent(Profile);
    f.detectChanges();
    TestBed.inject(HttpTestingController).expectOne('/api/profile').flush({ user });
    f.detectChanges();
    return f;
  }
  it('shows the person icon when no photo exists', () => {
    const f = load();
    expect(f.nativeElement.querySelector('app-avatar ng-icon')).toBeTruthy();
    expect(f.nativeElement.querySelector('app-avatar img')).toBeNull();
  });
  it('rejects unsupported files and uploads valid photos only after explicit save', () => {
    const c = load().componentInstance;
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:preview');
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    c.choosePhoto({
      target: { files: [new File(['test'], 'test.svg', { type: 'image/svg+xml' })] },
    } as unknown as Event);
    expect(c.photoError()).toContain('JPEG');
    c.choosePhoto({
      target: { files: [new File(['test'], 'test.png', { type: 'image/png' })] },
    } as unknown as Event);
    expect(c.preview()).toBe('blob:preview');
    TestBed.inject(HttpTestingController).expectNone((r) => r.method === 'POST');
    c.savePhoto();
    c.savePhoto();
    const upload = TestBed.inject(HttpTestingController).expectOne('/api/profile/avatar');
    expect(upload.request.body.get('avatar').name).toBe('test.png');
    upload.flush({ user: { ...user, avatar_url: '/api/user/1/avatar?v=new' } });
    expect(TestBed.inject(AuthService).user()?.avatar_url).toContain('v=new');
    expect(c.preview()).toBeNull();
  });
  it('retains personal details on a validation error', () => {
    const c = load().componentInstance;
    c.infoForm.controls.name.setValue('New name');
    c.saveInfo();
    TestBed.inject(HttpTestingController)
      .expectOne((r) => r.method === 'PUT')
      .flush(
        { errors: { email: ['Email already in use.'] } },
        { status: 422, statusText: 'Invalid' },
      );
    expect(c.infoError()).toContain('already in use');
    expect(c.infoForm.controls.name.value).toBe('New name');
  });
  it('does not send mismatched new passwords', () => {
    const c = load().componentInstance;
    c.passwordForm.setValue({
      current_password: 'old-password',
      password: 'New-password!12',
      password_confirmation: 'different-password',
    });
    c.savePassword();
    expect(c.passwordError()).toContain('do not match');
    TestBed.inject(HttpTestingController).expectNone('/api/profile/password');
  });
});
