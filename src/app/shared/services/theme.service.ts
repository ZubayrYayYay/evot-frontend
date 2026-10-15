import { DOCUMENT } from '@angular/common';
import { DestroyRef, Injectable, inject, signal } from '@angular/core';
export type ThemePreference = 'light' | 'dark' | 'system';
@Injectable({ providedIn: 'root' })
export class ThemeService {
  private document = inject(DOCUMENT);
  readonly preference = signal<ThemePreference>('system');
  readonly dark = signal(false);
  private media = this.document.defaultView?.matchMedia?.('(prefers-color-scheme: dark)');
  constructor() {
    try {
      const saved = localStorage.getItem('evot-theme');
      if (saved === 'light' || saved === 'dark') this.preference.set(saved);
    } catch {}
    const update = () => this.apply();
    this.media?.addEventListener('change', update);
    inject(DestroyRef).onDestroy(() => this.media?.removeEventListener('change', update));
    this.apply();
  }
  setPreference(value: string) {
    if (!['light', 'dark', 'system'].includes(value)) return;
    this.preference.set(value as ThemePreference);
    try {
      localStorage.setItem('evot-theme', value);
    } catch {}
    this.apply();
  }
  private apply() {
    const dark =
      this.preference() === 'dark' || (this.preference() === 'system' && !!this.media?.matches);
    this.dark.set(dark);
    this.document.documentElement.dataset['theme'] = dark ? 'evot-gold-dark' : 'evot-gold-theme';
    this.document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
  }
}
