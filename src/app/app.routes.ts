import { AccessDenied } from './shared/components/access-denied';
import { Routes } from '@angular/router';
import { authRoutes } from './auth/auth.routes';
import { mainRoutes } from './main/main.routes';
import { mobileRoutes } from './mobile/mobile.routes';

export const routes: Routes = [
    {path:'access-denied',component:AccessDenied,title:'Access unavailable'},
    { path: "", redirectTo: "login", pathMatch: "full" },
    ...authRoutes,
    ...mainRoutes,
    ...mobileRoutes,
];
