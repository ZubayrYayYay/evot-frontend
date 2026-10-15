import { I18N_IMPORTS } from '../../i18n/i18n';
import { passwordPolicy } from '../../services/password-policy';
import { Component, DestroyRef, ElementRef, Input, ViewChild, inject, signal } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { FormBuilder, FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, catchError, debounceTime, distinctUntilChanged, of, switchMap } from 'rxjs';
import { AuthService } from '../../services/auth.service';
import { budgetError } from '../../budget-ui';
import { Avatar } from '../avatar/avatar';

@Component({
  selector: 'app-admin-workspace',
  imports: [...I18N_IMPORTS, ReactiveFormsModule, RouterLink, Avatar],
  templateUrl: './admin-workspace.html',
  styleUrls: ['../budget-workspace.css', './admin-workspace.css'],
})
export class AdminWorkspace {
  @Input() kind: 'sector' | 'user' | 'role' = 'sector';
  readonly auth = inject(AuthService);
  private http = inject(HttpClient);
  private fb = inject(FormBuilder);
  private destroyRef = inject(DestroyRef);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private reload = new Subject<void>();
  @ViewChild('editor', { static: true }) editor!: ElementRef<HTMLDialogElement>;
  @ViewChild('confirmation', { static: true }) confirmation!: ElementRef<HTMLDialogElement>;
  readonly rows = signal<any[]>([]);
  readonly total = signal(0);
  readonly page = signal(1);
  readonly search = new FormControl('', { nonNullable: true });
  readonly status = signal('');
  readonly loading = signal(true);
  readonly error = signal('');
  readonly formError = signal('');
  readonly success = signal('');
  readonly saving = signal(false);
  readonly deleting = signal(false);
  readonly editing = signal<any>(null);
  readonly deletingRow = signal<any>(null);
  readonly deleteError = signal('');
  readonly roles = signal<any[]>([]);
  readonly sectors = signal<any[]>([]);
  readonly modules = signal<any[]>([]);
  readonly choicesLoading = signal(false);
  readonly choicesError = signal('');
  readonly selectedPermissions = signal<number[]>([]);
  readonly readOnly = signal(false);
  readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(255)]],
    description: ['', Validators.maxLength(1000)],
    shortform: [''],
    is_active: [true],
    email: [''],
    password: [''],
    password_confirmation: [''],
    role_id: [''],
    sector_id: [''],
    status: ['pending'],
  });
  get module() {
    return this.kind === 'sector' ? 'sector_management' : this.kind + '_management';
  }
  get title() {
    return this.kind === 'sector'
      ? 'Departments'
      : this.kind === 'user'
        ? 'User accounts'
        : 'Roles and permissions';
  }
  get singular() {
    return this.kind === 'sector' ? 'department' : this.kind;
  }
  get endpoint() {
    return '/api/' + (this.kind === 'sector' ? 'sectors' : this.kind);
  }
  get totalPages() {
    return Math.max(1, Math.ceil(this.total() / 10));
  }
  get canCreate() {
    return this.auth.hasPermission('create_' + this.module);
  }
  get canUpdate() {
    return this.auth.hasPermission('update_' + this.module);
  }
  get canDelete() {
    return this.auth.hasPermission('delete_' + this.module);
  }
  get profileLink() {
    return this.router.url.startsWith('/mobile') ? '/mobile/others/profile' : '/profile';
  }
  get flatPermissions(): any[] {
    return this.modules().flatMap((m) => m.permissions);
  }
  get protectedRole() {
    return this.editing()?.name === 'Super Admin' && this.kind === 'role';
  }
  ngOnInit() {
    this.reload
      .pipe(
        switchMap(() => {
          this.loading.set(true);
          this.error.set('');
          let params = new HttpParams()
            .set('page', this.page())
            .set('limit', 10)
            .set('search', this.search.value.trim());
          if (this.status()) params = params.set('status', this.status());
          return this.http.get<any>(this.endpoint, { params }).pipe(
            catchError((e) => {
              this.error.set(
                budgetError(
                  e,
                  'Could not load ' + this.title.toLowerCase() + '. Please try again.',
                ),
              );
              return of(null);
            }),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((res) => {
        this.rows.set(res?.[this.kind === 'sector' ? 'sectors' : this.kind + 's'] ?? []);
        this.total.set(res?.total ?? 0);
        this.loading.set(false);
      });
    this.search.valueChanges
      .pipe(debounceTime(300), distinctUntilChanged(), takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.page.set(1);
        this.load();
      });
    this.load();
    this.loadChoices();
    const action = this.route.snapshot.data['action'];
    if (action === 'create') this.open();
    if (action === 'edit')
      this.http
        .get<any>(this.endpoint + '/' + this.route.snapshot.paramMap.get('id'))
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: (row) => this.open(row),
          error: (e) => this.error.set(budgetError(e, 'Could not load this record.')),
        });
  }
  load() {
    this.reload.next();
  }
  loadChoices() {
    if (this.kind === 'sector' || (this.kind === 'user' && !this.canCreate && !this.canUpdate))
      return;
    this.choicesLoading.set(true);
    this.choicesError.set('');
    this.http
      .get<any>(
        this.endpoint + (this.kind === 'role' ? '/permissions/all' : '/lookup-dependencies'),
      )
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          if (this.kind === 'role') this.modules.set(res);
          else {
            this.roles.set(res.roles);
            this.sectors.set(res.sectors);
          }
          this.choicesLoading.set(false);
        },
        error: (e) => {
          this.choicesError.set(budgetError(e, 'Could not load form choices. Try again.'));
          this.choicesLoading.set(false);
        },
      });
  }
  changeStatus(value: string) {
    this.status.set(value);
    this.page.set(1);
    this.load();
  }
  clearFilters() {
    this.search.setValue('', { emitEvent: false });
    this.changeStatus('');
  }
  changePage(page: number) {
    if (page >= 1 && page <= this.totalPages && !this.loading()) {
      this.page.set(page);
      this.load();
    }
  }
  owns(row: any) {
    return this.kind === 'user'
      ? row.id === this.auth.user()?.id
      : this.kind === 'role' && row.id === this.auth.user()?.role.id;
  }
  withinAuthority(row: any) {
    if (this.auth.user()?.role.name === 'Super Admin') return true;
    if ((this.kind === 'role' ? row.name : row.role?.name) === 'Super Admin') return false;
    const codes =
      this.kind === 'role'
        ? (row.permissions ?? []).map((p: any) => p.code_name)
        : (row.permissions ?? []);
    return codes.every((p: string) => this.auth.hasPermission(p));
  }
  editable(row: any) {
    return (
      this.canUpdate &&
      !this.owns(row) &&
      this.withinAuthority(row) &&
      !(this.kind === 'role' && row.name === 'Super Admin')
    );
  }
  removable(row: any) {
    return (
      this.canDelete &&
      !this.owns(row) &&
      this.withinAuthority(row) &&
      !row.users_count &&
      !row.allocations_count &&
      !row.applications_count &&
      !(this.kind === 'role' && row.name === 'Super Admin')
    );
  }
  invalid(key: keyof typeof this.form.controls) {
    const c = this.form.controls[key];
    return c.touched && c.invalid;
  }
  open(row: any = null, readOnly = false) {
    this.editing.set(row);
    this.readOnly.set(readOnly || !!(row && !this.editable(row)));
    this.formError.set('');
    this.form.enable();
    for (const c of Object.values(this.form.controls)) c.clearValidators();
    this.form.controls.name.setValidators([Validators.required, Validators.maxLength(255)]);
    this.form.controls.description.setValidators(Validators.maxLength(1000));
    if (this.kind === 'sector')
      this.form.controls.shortform.setValidators([Validators.required, Validators.maxLength(50)]);
    if (this.kind === 'user') {
      this.form.controls.email.setValidators([
        Validators.required,
        Validators.email,
        Validators.maxLength(255),
      ]);
      this.form.controls.password.setValidators(
        row ? [passwordPolicy] : [Validators.required, passwordPolicy],
      );
    }
    this.form.reset({
      name: row?.name ?? '',
      description: row?.description ?? '',
      shortform: row?.shortform ?? '',
      is_active: row?.is_active ?? true,
      email: row?.email ?? '',
      password: '',
      password_confirmation: '',
      role_id: row?.role_id ? String(row.role_id) : '',
      sector_id: row?.sector_id ? String(row.sector_id) : '',
      status: row?.status ?? 'pending',
    });
    this.selectedPermissions.set(
      (row?.permissions ?? [])
        .filter((p: any) => p.pivot?.is_allow !== false && p.pivot?.is_allow !== 0)
        .map((p: any) => p.id),
    );
    if (this.readOnly()) this.form.disable();
    this.editor.nativeElement.showModal();
  }
  close(event?: Event) {
    if (this.saving()) {
      event?.preventDefault();
      return;
    }
    this.editor.nativeElement.close();
    if (this.route.snapshot.data['action']) this.router.navigate(['/' + this.kind + '-management']);
  }
  selected(id: number) {
    return this.protectedRole || this.selectedPermissions().includes(id);
  }
  toggle(permission: any, checked: boolean) {
    let ids = new Set(this.selectedPermissions());
    if (checked) {
      const add = (p: any) => {
        if (ids.has(p.id) || !this.auth.hasPermission(p.code_name)) return;
        ids.add(p.id);
        for (const dep of p.dependencies ?? []) {
          const required = this.flatPermissions.find((d) => d.code_name === dep);
          if (required) add(required);
        }
      };
      add(permission);
    } else {
      ids.delete(permission.id);
      let changed = true;
      while (changed) {
        changed = false;
        for (const p of this.flatPermissions)
          if (
            ids.has(p.id) &&
            (p.dependencies ?? []).some(
              (d: string) =>
                !this.flatPermissions.some((item) => item.code_name === d && ids.has(item.id)),
            )
          ) {
            ids.delete(p.id);
            changed = true;
          }
      }
    }
    this.selectedPermissions.set([...ids]);
  }
  selectGroup(module: any, checked: boolean) {
    for (const p of module.permissions) this.toggle(p, checked);
  }
  save() {
    if (this.saving() || this.readOnly() || this.choicesLoading() || this.choicesError()) return;
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    const v = this.form.getRawValue();
    if (!v.name.trim()) {
      this.formError.set('Enter a name.');
      return;
    }
    if (this.kind === 'user' && v.password !== v.password_confirmation) {
      this.formError.set('The passwords do not match.');
      return;
    }
    if (this.kind === 'user' && v.status === 'active' && !v.role_id) {
      this.formError.set('Choose a role before activating this account.');
      return;
    }
    const payload =
      this.kind === 'sector'
        ? {
            name: v.name.trim(),
            shortform: v.shortform.trim(),
            description: v.description,
            is_active: v.is_active,
          }
        : this.kind === 'role'
          ? {
              name: v.name.trim(),
              description: v.description,
              permissions: this.selectedPermissions(),
            }
          : {
              name: v.name.trim(),
              email: v.email.trim(),
              password: v.password || null,
              password_confirmation: v.password_confirmation || null,
              role_id: v.role_id || null,
              sector_id: v.sector_id || null,
              status: v.status,
            };
    this.saving.set(true);
    this.formError.set('');
    this.success.set('');
    const row = this.editing();
    const req = row
      ? this.http.put(this.endpoint + '/' + row.id, payload)
      : this.http.post(this.endpoint, payload);
    req.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.saving.set(false);
        this.close();
        this.success.set(this.title + ': changes saved.');
        this.load();
        this.loadChoices();
      },
      error: (e) => {
        this.saving.set(false);
        this.formError.set(budgetError(e, 'Could not save. Your entries have been kept.'));
      },
    });
  }
  askDelete(row: any) {
    if (!this.removable(row)) return;
    this.deletingRow.set(row);
    this.deleteError.set('');
    this.confirmation.nativeElement.showModal();
  }
  closeDelete(event?: Event) {
    if (this.deleting()) event?.preventDefault();
    else this.confirmation.nativeElement.close();
  }
  remove() {
    const row = this.deletingRow();
    if (!row || this.deleting()) return;
    this.deleting.set(true);
    this.deleteError.set('');
    this.http
      .delete(this.endpoint + '/' + row.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.deleting.set(false);
          this.closeDelete();
          this.success.set('Record deleted.');
          if (this.rows().length === 1 && this.page() > 1) this.page.update((p) => p - 1);
          this.load();
        },
        error: (e) => {
          this.deleting.set(false);
          this.deleteError.set(budgetError(e, 'Could not delete this record.'));
        },
      });
  }
}
