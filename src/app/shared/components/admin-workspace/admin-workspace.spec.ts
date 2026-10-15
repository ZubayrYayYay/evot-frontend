import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { AdminWorkspace } from './admin-workspace';
import { AuthService } from '../../services/auth.service';
const user = {
  id: 1,
  name: 'Admin',
  email: 'admin@example.test',
  status: 'active',
  role: { id: 1, name: 'Super Admin' },
  sector: null,
};
const permissions = [
  {
    id: 1,
    code_name: 'view_sector_management',
    name: 'View',
    description: 'View departments',
    dependencies: [],
  },
  {
    id: 2,
    code_name: 'create_sector_management',
    name: 'Create',
    description: 'Create departments',
    dependencies: ['view_sector_management'],
  },
];
describe('Management forms', () => {
  beforeEach(() =>
    TestBed.configureTestingModule({
      imports: [AdminWorkspace],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }),
  );
  afterEach(() => TestBed.inject(HttpTestingController).verify({ ignoreCancelled: true }));
  function load(kind: 'sector' | 'user' | 'role' = 'sector') {
    TestBed.inject(AuthService).user.set(user);
    const fixture = TestBed.createComponent(AdminWorkspace);
    fixture.componentRef.setInput('kind', kind);
    fixture.detectChanges();
    const http = TestBed.inject(HttpTestingController);
    http
      .expectOne(
        (r) =>
          r.url === '/api/' + (kind === 'sector' ? 'sectors' : kind) && !r.url.includes('lookup'),
      )
      .flush({ [kind === 'sector' ? 'sectors' : kind + 's']: [], total: 0 });
    if (kind === 'role')
      http
        .expectOne('/api/role/permissions/all')
        .flush([{ id: 1, name: 'Departments', permissions }]);
    if (kind === 'user')
      http.expectOne('/api/user/lookup-dependencies').flush({ roles: [], sectors: [] });
    return fixture;
  }
  it('automatically selects required view access and removes dependent actions when view is cleared', () => {
    const c = load('role').componentInstance;
    c.toggle(permissions[1], true);
    expect(c.selectedPermissions()).toEqual([2, 1]);
    c.toggle(permissions[0], false);
    expect(c.selectedPermissions()).toEqual([]);
  });
  it('protects the built-in administrator role and current account in the interface', () => {
    const c = load('role').componentInstance;
    expect(c.editable({ id: 1, name: 'Super Admin' })).toBe(false);
    expect(c.removable({ id: 1, name: 'Super Admin' })).toBe(false);
  });
  it('keeps input on failure and prevents duplicate form submissions', () => {
    const c = load().componentInstance;
    c.form.patchValue({ name: 'Academic', shortform: 'ACA' });
    c.save();
    c.save();
    TestBed.inject(HttpTestingController)
      .expectOne((r) => r.method === 'POST')
      .flush(
        { errors: { shortform: ['Abbreviation already in use.'] } },
        { status: 422, statusText: 'Invalid' },
      );
    expect(c.formError()).toContain('already in use');
    expect(c.form.controls.name.value).toBe('Academic');
    expect(c.saving()).toBe(false);
  });
  it('does not load account editing choices or show create controls to a viewer', () => {
    TestBed.inject(AuthService).user.set({
      ...user,
      role: { id: 2, name: 'Viewer' },
      permissions: ['view_user_management'],
    });
    const f = TestBed.createComponent(AdminWorkspace);
    f.componentRef.setInput('kind', 'user');
    f.detectChanges();
    TestBed.inject(HttpTestingController)
      .expectOne('/api/user?page=1&limit=10&search=')
      .flush({ users: [], total: 0 });
    f.detectChanges();
    expect(f.nativeElement.textContent).not.toContain('+ Add user');
    TestBed.inject(HttpTestingController).expectNone('/api/user/lookup-dependencies');
  });
  it('requires a role before activating an account', () => {
    const c = load('user').componentInstance;
    c.form.patchValue({
      name: 'Person',
      email: 'person@example.test',
      status: 'active',
      password: 'Long-password!',
      password_confirmation: 'Long-password!',
    });
    c.save();
    expect(c.formError()).toContain('Choose a role');
    TestBed.inject(HttpTestingController).expectNone((r) => r.method === 'POST');
  });
});
