import { Injectable, effect, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { AuthService } from './auth.service';
import {
  Observable,
  Subject,
  catchError,
  filter,
  fromEvent,
  merge,
  of,
  switchMap,
  timer,
} from 'rxjs';

export interface InboxItem {
  id: string;
  data: { title: string; body: string; reference: string; event?: string };
  read_at: string | null;
  created_at: string;
}
@Injectable({ providedIn: 'root' })
export class NotificationService {
  private http = inject(HttpClient);
  private auth = inject(AuthService);
  private refreshTrigger = new Subject<void>();
  private incomingSubject = new Subject<void>();
  readonly incoming$ = this.incomingSubject.asObservable();
  readonly unread = signal(0);
  constructor() {
    effect((cleanup) => {
      this.unread.set(0);
      if (!this.auth.user()) return;
      const triggers: Observable<unknown>[] = [timer(0, 15000), this.refreshTrigger];
      if (typeof document !== 'undefined') {
        triggers.push(fromEvent(document, 'visibilitychange').pipe(filter(() => !document.hidden)));
      }
      if (typeof window !== 'undefined') {
        triggers.push(fromEvent(window, 'focus'));
      }
      const poll = merge(...triggers)
        .pipe(
          switchMap(() =>
            typeof document !== 'undefined' && document.hidden
              ? of(null)
              : this.http
                  .get<{ unread: number }>('/api/notifications/count')
                  .pipe(catchError(() => of(null))),
          ),
        )
        .subscribe((result) => {
          if (result) this.unread.set(result.unread);
        });
      cleanup(() => poll.unsubscribe());
    });
  }
  refresh() {
    this.refreshTrigger.next();
  }
  notifyIncoming() {
    this.incomingSubject.next();
  }
  list(page = 1) {
    return this.http.get<{ data: InboxItem[]; last_page: number; unread: number }>(
      '/api/notifications',
      { params: { page } },
    );
  }
  read(id: string) {
    return this.http.put('/api/notifications/' + id + '/read', {});
  }
  readAll() {
    return this.http.put('/api/notifications/read-all', {});
  }
}
