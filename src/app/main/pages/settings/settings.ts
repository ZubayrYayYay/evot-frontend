import { I18N_IMPORTS } from '../../../shared/i18n/i18n';
import { I18n } from '../../../shared/i18n/i18n';
import { Component, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { ThemeService } from '../../../shared/services/theme.service';
import { APP_RUNTIME } from '../../../shared/services/runtime';
interface Preferences {
  email: boolean;
  push: boolean;
  email_available: boolean;
  push_available: boolean;
}
@Component({
  imports: [...I18N_IMPORTS],
  selector: 'app-settings',
  templateUrl: './settings.html',
  styleUrl: './settings.css',
})
export class Settings {
  readonly i18n = inject(I18n);
  readonly languageBusy = signal(false);
  saveLanguage(value: string, select?: HTMLSelectElement) {
    if (this.languageBusy() || !['en', 'ms'].includes(value)) return;
    this.languageBusy.set(true);
    this.error.set('');
    this.message.set('');
    this.http.put<{ locale: string }>('/api/preferences/language', { locale: value }).subscribe({
      next: (result) => {
        this.i18n.use(result.locale);
        this.languageBusy.set(false);
        this.message.set('Language preference saved.');
      },
      error: () => {
        if (select) select.value = this.i18n.language();
        this.languageBusy.set(false);
        this.error.set('Could not save your language. Please try again.');
      },
    });
  }
  readonly theme = inject(ThemeService);
  readonly runtime = inject(APP_RUNTIME);
  private http = inject(HttpClient);
  readonly modes = [
    { value: 'light', title: 'Light', detail: 'Bright surfaces and clear contrast.' },
    { value: 'dark', title: 'Dark', detail: 'Softer brightness for darker rooms.' },
    {
      value: 'system',
      title: 'Follow device',
      detail: 'Match your device’s appearance automatically.',
    },
  ];
  readonly preferences = signal<Preferences | null>(null);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly message = signal('');
  constructor() {
    this.load();
  }
  load() {
    this.error.set('');
    this.http.get<Preferences>('/api/notification-preferences').subscribe({
      next: (p) => this.preferences.set(p),
      error: () => this.error.set('Could not load notification settings. Please try again.'),
    });
  }
  async save(kind: 'email' | 'push', value: boolean) {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    this.message.set('');
    try {
      if (kind === 'push' && value) await this.runtime.enablePush?.();
      const p = await firstValueFrom(
        this.http.put<Preferences>('/api/notification-preferences', { [kind]: value }),
      );
      this.preferences.set(p);
      if (kind === 'push' && !value) await this.runtime.disablePush?.();
      this.message.set('Notification preferences saved.');
    } catch (e: any) {
      this.error.set(
        e?.error?.message || e?.message || 'Could not save your preferences. Try again.',
      );
    } finally {
      this.busy.set(false);
    }
  }
}
