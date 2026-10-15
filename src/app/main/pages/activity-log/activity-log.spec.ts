import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { I18n } from '../../../shared/i18n/i18n';
import { ActivityLog } from './activity-log';
const entry = {
  id: 1,
  actor_name: 'Nur Aisyah',
  actor_id: 1,
  module: 'settings',
  action: 'settings.change_language',
  outcome: 'success',
  subject_id: '1',
  status_code: 200,
  changed_fields: ['locale'],
  occurred_at: '2026-10-13T00:00:00Z',
};
describe('Activity log', () => {
  beforeEach(() => {
    localStorage.removeItem('evot-language');
    TestBed.configureTestingModule({
      imports: [ActivityLog],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
  });
  afterEach(() => {
    TestBed.inject(HttpTestingController).verify();
    localStorage.removeItem('evot-language');
  });
  it('displays server records and translates the action without changing actor names', () => {
    const f = TestBed.createComponent(ActivityLog);
    TestBed.inject(HttpTestingController)
      .expectOne((r) => r.url === '/api/activity-logs')
      .flush({ entries: [entry], total: 1, last_page: 1, modules: ['settings'] });
    TestBed.inject(I18n).use('ms');
    f.detectChanges();
    expect(f.nativeElement.textContent).toContain('Bahasa ditukar');
    expect(f.nativeElement.textContent).toContain('Nur Aisyah');
  });
  it('sends filters, resets pagination and handles permission denial', () => {
    const f = TestBed.createComponent(ActivityLog);
    const h = TestBed.inject(HttpTestingController);
    h.expectOne((r) => r.url === '/api/activity-logs').flush({
      entries: [],
      total: 0,
      last_page: 1,
      modules: [],
    });
    const c = f.componentInstance;
    c.page = 4;
    c.search = 'Aisyah';
    c.module = 'auth';
    c.from = '2026-10-13';
    c.to = '2026-10-14';
    c.outcome = 'denied';
    c.load(true);
    const req = h.expectOne((r) => r.url === '/api/activity-logs');
    expect(req.request.params.get('page')).toBe('1');
    expect(req.request.params.get('search')).toBe('Aisyah');
    expect(req.request.params.get('outcome')).toBe('denied');
    expect(req.request.params.get('to')).toBe('2026-10-14');
    req.flush({}, { status: 403, statusText: 'Forbidden' });
    f.detectChanges();
    expect(f.nativeElement.textContent).toContain('do not have permission');
    expect(c.loading()).toBe(false);
  });
});
