import { Directive, TemplateRef, ViewContainerRef, effect, inject, input } from '@angular/core';
import { AuthService } from '../services/auth.service';
@Directive({ selector: '[appCan]' })
export class CanDirective {
  readonly appCan = input.required<string>();
  private auth = inject(AuthService);
  private template = inject(TemplateRef);
  private container = inject(ViewContainerRef);
  constructor() {
    effect(() => {
      this.container.clear();
      if (this.auth.hasPermission(this.appCan())) this.container.createEmbeddedView(this.template);
    });
  }
}
