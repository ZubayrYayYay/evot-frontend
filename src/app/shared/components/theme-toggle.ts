import { TranslatePipe } from '../i18n/i18n';
import { Component, inject } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { bootstrapSun, bootstrapMoonStars } from '@ng-icons/bootstrap-icons';
import { ThemeService } from '../services/theme.service';

@Component({
  selector: 'app-theme-toggle',
  imports: [TranslatePipe, NgIcon],
  providers: [provideIcons({ bootstrapSun, bootstrapMoonStars })],
  template: `<label
    class="swap swap-rotate btn btn-ghost btn-circle"
    [title]="(theme.dark() ? 'Switch to light mode' : 'Switch to dark mode') | t"
  >
    <input
      type="checkbox"
      [attr.aria-label]="'Dark mode' | t"
      [checked]="theme.dark()"
      (change)="theme.setPreference($any($event.target).checked ? 'dark' : 'light')"
    />
    <ng-icon class="swap-off" name="bootstrapSun" size="22px" aria-hidden="true" />
    <ng-icon class="swap-on" name="bootstrapMoonStars" size="22px" aria-hidden="true" />
  </label>`,
})
export class ThemeToggle {
  readonly theme = inject(ThemeService);
}
