import { I18N_IMPORTS } from '../../../shared/i18n/i18n';
import { ThemeToggle } from '../../../shared/components/theme-toggle';
import { NotificationBell } from '../../../shared/components/notification-bell';
import { Avatar } from '../../../shared/components/avatar/avatar';
import { AuthService } from '../../../shared/services/auth.service';
import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, NavigationEnd, Router, RouterLink } from '@angular/router';
import { filter, map } from 'rxjs';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { bootstrapArrowLeft } from '@ng-icons/bootstrap-icons';

@Component({
  selector: 'app-header-others',
  imports: [...I18N_IMPORTS, ThemeToggle, NotificationBell, NgIcon, RouterLink, Avatar],
  providers: [
    provideIcons({
      bootstrapArrowLeft,
    }),
  ],
  templateUrl: './header-others.html',
  styleUrl: './header-others.css',
})
export class HeaderOthers {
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
