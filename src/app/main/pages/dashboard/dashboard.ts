import { I18N_IMPORTS } from '../../../shared/i18n/i18n';
import { CanDirective } from '../../../shared/directives/can.directive';
import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, catchError, of, switchMap } from 'rxjs';
import { DashboardData, DashboardService } from '../../../shared/services/dashboard.service';

@Component({
  selector: 'app-dashboard',
  imports: [...I18N_IMPORTS, CanDirective, RouterLink],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
})
export class Dashboard implements OnInit {
  private service = inject(DashboardService);
  private destroyRef = inject(DestroyRef);
  private router = inject(Router);
  private refresh = new Subject<void>();
  readonly year = signal(new Date().getFullYear());
  readonly data = signal<DashboardData | null>(null);
  readonly loading = signal(true);
  readonly error = signal('');
  get years() {
    return [...new Set([this.year(), ...(this.data()?.years ?? []).map(Number)])].sort(
      (a, b) => b - a,
    );
  }
  get masterLink() {
    return this.router.url.startsWith('/mobile') ? '/mobile/others/master-fund' : '/master-fund';
  }
  get applicationsLink() {
    return this.router.url.startsWith('/mobile') ? '/mobile/fund-application' : '/fund-application';
  }

  ngOnInit() {
    this.refresh
      .pipe(
        switchMap(() => {
          this.loading.set(true);
          this.error.set('');
          return this.service.getDashboard(this.year()).pipe(
            catchError((error) => {
              this.error.set(
                error.status === 403
                  ? 'You do not have access to the institution dashboard.'
                  : 'Could not load the dashboard. Please try again.',
              );
              return of(null);
            }),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((data) => {
        this.data.set(data);
        this.loading.set(false);
      });
    this.reload();
  }
  reload() {
    this.refresh.next();
  }
  changeYear(value: string) {
    this.year.set(Number(value));
    this.reload();
  }
  percentage(allocated: string, total: string) {
    return Number(total) > 0
      ? Math.max(0, Math.min(100, (Number(allocated) / Number(total)) * 100))
      : 0;
  }
}
