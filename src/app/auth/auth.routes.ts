import { setupGuard } from '../shared/guards/setup.guard';
import { Routes } from '@angular/router';
import { Layout } from './layout/layout';
import { Login } from './pages/login/login';
import { Register } from './pages/register/register';
import { ForgotPassword } from './pages/forgot-password/forgot-password';
import { CreateSuperadmin } from './pages/create-superadmin/create-superadmin';

export const authRoutes: Routes = [
  {
    path: '',
    component: Layout,
    children: [
      {path:'reset-password',loadComponent:()=>import('./pages/reset-password/reset-password').then(m=>m.ResetPassword),title:'Reset password'},
      {
        path: 'login',
        canActivate: [setupGuard],
        component: Login,
        title: 'Login',
      },
      {
        path: 'register',
        component: Register,
        title: 'Register',
      },
      {
        path: 'forgot-password',
        component: ForgotPassword,
        title: 'Forgot Password',
      },
      {
        path: 'create-super-admin',
        component: CreateSuperadmin,
        title: 'Create Super Admin'
      },
    ],
  },
];
