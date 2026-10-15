import { Injectable, inject, effect, signal } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';
import { I18n } from './shared/i18n/i18n';
@Injectable()
export class TemplatePageTitleStrategy extends TitleStrategy {
  private titleService = inject(Title);
  private i18n = inject(I18n);
  private page = signal('');
  constructor() {
    super();
    effect(() =>
      this.titleService.setTitle(this.page() ? `${this.i18n.t(this.page())} | eVOT` : 'eVOT'),
    );
  }
  override updateTitle(snapshot: RouterStateSnapshot) {
    this.page.set(this.buildTitle(snapshot) ?? '');
  }
}
