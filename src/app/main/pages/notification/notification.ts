import { I18N_IMPORTS, I18n } from '../../../shared/i18n/i18n';
import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { NotificationService, InboxItem } from '../../../shared/services/notification.service';
import { AuthService } from '../../../shared/services/auth.service';
@Component({
  selector: 'app-notification',
  imports: [...I18N_IMPORTS, RouterLink],
  templateUrl: './notification.html',
})
export class Notification {
  private i18n = inject(I18n);
  notificationTitle(item: InboxItem) {
    const titles: Record<string, string> = {
      submitted: 'New fund application',
      approved: 'Application approved',
      rejected: 'Application rejected',
    };
    return this.i18n.t(titles[item.data.event ?? ''] ?? item.data.title);
  }
  notificationBody(item: InboxItem) {
    const messages: Record<string, string> = {
      submitted: '{0} is ready for review.',
      approved: 'Your application {0} was approved.',
      rejected: 'Your application {0} was rejected.',
    };
    const key = messages[item.data.event ?? ''];
    return key ? this.i18n.t(key, [item.data.reference]) : item.data.body;
  }

  readonly inbox = inject(NotificationService);
  readonly auth = inject(AuthService);
  private router = inject(Router);
  readonly items = signal<InboxItem[]>([]);
  readonly loading = signal(false);
  readonly error = signal('');
  readonly busy = signal(false);
  page = 1;
  lastPage = 1;
  get mobile() {
    return this.router.url.startsWith('/mobile');
  }
  get applicationPath() {
    return this.mobile ? '/mobile/fund-application' : '/fund-application';
  }
  constructor() {
    this.load();
    this.inbox.incoming$.pipe(takeUntilDestroyed()).subscribe(() => this.load(1));
  }
  load(page = this.page) {
    if (this.loading()) return;
    this.loading.set(true);
    this.error.set('');
    this.inbox.list(page).subscribe({
      next: (r) => {
        this.page = page;
        this.items.set(r.data);
        this.lastPage = r.last_page;
        this.inbox.unread.set(r.unread);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Could not load notifications. Please try again.');
        this.loading.set(false);
      },
    });
  }
  read(item?: InboxItem) {
    if (this.busy()) return;
    this.busy.set(true);
    (item ? this.inbox.read(item.id) : this.inbox.readAll()).subscribe({
      next: () => {
        this.busy.set(false);
        this.load();
      },
      error: () => {
        this.busy.set(false);
        this.error.set('Could not mark notifications as read. Please retry.');
      },
    });
  }
}
