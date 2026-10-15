import { Injectable, effect, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { AuthService } from './auth.service';
import { catchError, of, switchMap, timer } from 'rxjs';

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
  readonly unread = signal(0);
  constructor() {
    effect((cleanup) => {
      this.unread.set(0);
      if (!this.auth.user()) return;
      const poll = timer(0, 60000)
        .pipe(
          switchMap(() =>
            document.hidden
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
