import { bootstrapApplication } from '@angular/platform-browser';
import { provideAppInitializer, inject } from '@angular/core';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { App } from '../src/app/app';
import { appConfig } from '../src/app/app.config';
import { APP_RUNTIME } from '../src/app/shared/services/runtime';
import { sessionInterceptor } from '../src/app/shared/interceptors/session.interceptor';
import { nativeRuntime, nativeApiInterceptor } from './runtime';
import { MobileService } from './mobile.service';
bootstrapApplication(App, { providers:[...appConfig.providers,
  {provide:APP_RUNTIME,useValue:nativeRuntime},
  provideHttpClient(withInterceptors([sessionInterceptor,nativeApiInterceptor])),
  provideAppInitializer(()=>{inject(MobileService);}),
]}).catch(err=>console.error(err));
