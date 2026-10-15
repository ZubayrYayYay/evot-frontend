import { DOCUMENT, formatDate, formatCurrency, getCurrencySymbol } from '@angular/common';
import { Injectable, Pipe, PipeTransform, computed, inject, signal } from '@angular/core';
import { registerLocaleData } from '@angular/common';
import ms from '@angular/common/locales/ms';
import translations from './ms.json';
registerLocaleData(ms);
export type Language = 'en' | 'ms';
@Injectable({ providedIn: 'root' })
export class I18n {
  private document = inject(DOCUMENT);
  readonly language = signal<Language>('en');
  readonly locale = computed(() => (this.language() === 'ms' ? 'ms-MY' : 'en-MY'));
  constructor() {
    try {
      this.use(localStorage.getItem('evot-language'));
    } catch {
      this.use('en');
    }
  }
  use(value: unknown) {
    const language: Language = value === 'ms' ? 'ms' : 'en';
    this.language.set(language);
    this.document.documentElement.lang = language;
    try {
      localStorage.setItem('evot-language', language);
    } catch {}
  }
  t(value: unknown, params: unknown[] = []): any {
    if (typeof value !== 'string') return value;
    const key = value.replace(/\s+/g, ' ').trim();
    const catalog = translations as Record<string, string>;
    const text = this.language() === 'ms' ? (catalog[key] ?? key) : key;
    return text.replace(/\{(\d+)\}/g, (match, index) =>
      params[Number(index)] == null ? match : String(params[Number(index)]),
    );
  }
}
@Pipe({ name: 't', pure: false })
export class TranslatePipe implements PipeTransform {
  private i18n = inject(I18n);
  transform(value: unknown, params: unknown[] = []): any {
    return this.i18n.t(value, params);
  }
}
@Pipe({ name: 'localDate', pure: false })
export class LocalDatePipe implements PipeTransform {
  private i18n = inject(I18n);
  transform(
    value: string | number | Date | null | undefined,
    format = 'mediumDate',
    timezone?: string,
  ): string {
    return value == null ? '' : formatDate(value, format, this.i18n.locale(), timezone);
  }
}
@Pipe({ name: 'money', pure: false })
export class MoneyPipe implements PipeTransform {
  private i18n = inject(I18n);
  transform(
    value: string | number | null | undefined,
    code = 'MYR',
    display = 'symbol',
    digits?: string,
  ): string {
    if (value == null) return '';
    return formatCurrency(
      Number(value),
      this.i18n.locale(),
      display === 'code'
        ? code
        : display === 'symbol' || display === 'symbol-narrow'
          ? getCurrencySymbol(code, 'wide', this.i18n.locale())
          : display,
      code,
      digits,
    );
  }
}
export const I18N_IMPORTS = [TranslatePipe, LocalDatePipe, MoneyPipe];
