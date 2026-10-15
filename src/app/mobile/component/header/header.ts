import { I18N_IMPORTS } from '../../../shared/i18n/i18n';
import { ThemeToggle } from '../../../shared/components/theme-toggle';
import { NotificationBell } from '../../../shared/components/notification-bell';
import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, NavigationEnd, Router, RouterLink } from '@angular/router';
import { filter, map } from 'rxjs';
import { Avatar } from '../../../shared/components/avatar/avatar';
import { AuthService } from '../../../shared/services/auth.service';

@Component({
  selector: 'app-header',
  imports: [...I18N_IMPORTS, ThemeToggle, NotificationBell, Avatar, RouterLink],
  templateUrl: './header.html',
  styleUrl: './header.css',
})
export class Header {
  readonly auth = inject(AuthService);
  private router = inject(Router);
  private activatedRoute = inject(ActivatedRoute);

  currentRouteTitle = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map(() => {
        // Traverse down to the deepest activated child route
        let route = this.activatedRoute.root;
        while (route.firstChild) {
          route = route.firstChild;
        }
        // Return the title configured in your app-routing.ts
        return route.snapshot.title;
      }),
    ),
  );
}
