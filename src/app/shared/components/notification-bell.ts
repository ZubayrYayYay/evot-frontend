import { TranslatePipe } from '../i18n/i18n';
import { Component, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { bootstrapBell } from '@ng-icons/bootstrap-icons';
import { NotificationService } from '../services/notification.service';
@Component({
  selector: 'app-notification-bell',
  imports: [TranslatePipe, RouterLink, NgIcon],
  providers: [provideIcons({ bootstrapBell })],
  template: `<a
    class="btn btn-ghost btn-circle relative"
    [routerLink]="mobile() ? '/mobile/others/notification' : '/notification'"
    [attr.aria-label]="'Notifications, {0} unread' | t: [inbox.unread()]"
  >
    <ng-icon name="bootstrapBell" size="22px" />
    @if (inbox.unread()) {
      <span class="badge badge-xs badge-primary absolute right-0 top-0">{{
        inbox.unread() > 99 ? '99+' : inbox.unread()
      }}</span>
    }
  </a>`,
})
export class NotificationBell {
  readonly mobile = input(false);
  readonly inbox = inject(NotificationService);
}
