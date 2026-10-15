import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, TitleStrategy } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { sessionInterceptor } from './shared/interceptors/session.interceptor';

import { routes } from './app.routes';
import { TemplatePageTitleStrategy } from './TemplatePageTitleStrategy';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    { provide: TitleStrategy, useClass: TemplatePageTitleStrategy },
    provideHttpClient(withInterceptors([sessionInterceptor])),
  ]
};
