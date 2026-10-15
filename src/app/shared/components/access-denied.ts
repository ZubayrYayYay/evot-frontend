import { I18N_IMPORTS } from '../i18n/i18n';
import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../services/auth.service';
@Component({
  imports: [...I18N_IMPORTS, RouterLink],
  template: `<main class="max-w-xl mx-auto p-8">
    <h1 class="text-2xl font-bold">{{ 'This page is not available for your role' | t }}</h1>
    <p class="mt-3">
      {{ 'Ask your administrator if you need access. You can still manage your own profile.' | t }}
    </p>
    <a class="btn btn-primary mt-5" [routerLink]="auth.landing()">{{
      'Go to an available page' | t
    }}</a>
  </main>`,
})
export class AccessDenied {
  readonly auth = inject(AuthService);
}
