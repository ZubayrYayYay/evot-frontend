import { authGuard } from '../shared/guards/auth.guard';
import { Routes } from '@angular/router';
import { Layout } from './component/layout/layout';
import { Dashboard } from './pages/dashboard/dashboard';
import { MasterFund } from './pages/master-fund/master-fund';
import { FundManagement } from './pages/fund-management/fund-management';
import { allocationRoutes } from './pages/allocation/allocation.routes';
import { FundApplication } from './pages/fund-application/fund-application';
import { SectorManagement } from './pages/sector-management/sector-management';
import { UserManagement } from './pages/user-management/user-management';
import { RoleManagement } from './pages/role-management/role-management';
import { ActivityLog } from './pages/activity-log/activity-log';
import { Profile } from './pages/profile/profile';
import { Settings } from './pages/settings/settings';
import { Notification } from './pages/notification/notification';
import { AddRole } from './pages/role-management/add-role/add-role';
import { EditRole } from './pages/role-management/edit-role/edit-role';
import { AddUser } from './pages/user-management/add-user/add-user';
import { EditUser } from './pages/user-management/edit-user/edit-user';

export const mainRoutes: Routes = [
  {
    path: '',
    component: Layout,
    canActivateChild: [authGuard],
    children: [
      {
        path: 'dashboard',
        component: Dashboard,
        title: 'Dashboard',
      },
      { path: 'reports', loadComponent: () => import('./pages/reports/reports').then(m => m.Reports), title: 'Financial reports' },
      {
        path: 'financial-years',
        loadComponent: () => import('./pages/financial-years/financial-years').then((m) => m.FinancialYears),
        title: 'Financial Years',
      },
      {
        path: 'master-fund',
        component: MasterFund,
        title: 'Master Fund',
      },
      {
        path: 'fund-management',
        component: FundManagement,
        title: 'Fund Management',
      },
      ...allocationRoutes,
      {
        path: 'fund-application',
        component: FundApplication,
        title: 'Fund Application',
      },
      {
        path: 'expenditures',
        loadComponent: () => import('./pages/expenditures/expenditures').then((m) => m.Expenditures),
        title: 'Expenditure',
      },
      {
        path: 'sector-management',
        component: SectorManagement,
        title: 'Sector Management',
      },
      {
        path: 'user-management',
        component: UserManagement,
        title: 'User Management',
      },
      {
        path: 'user-management/add-user',
        component: UserManagement,
        data: {action: 'create'},
        title: 'Add User Account',
      },
      {
        path: 'user-management/edit-user/:id',
        component: UserManagement,
        data: {action: 'edit'},
        title: 'Edit User Account',
      },
      {
        path: 'role-management',
        component: RoleManagement,
        title: 'Role Management',
      },
      {
        path: 'role-management/add-role',
        component: RoleManagement,
        data: {action: 'create'},
        title: 'Add Role',
      },
      {
        path: 'role-management/edit-role/:id',
        component: RoleManagement,
        data: {action: 'edit'},
        title: 'Edit Role',
      },
      {
        path: 'activity-log',
        component: ActivityLog,
        title: 'Activity Log',
      },
      {
        path: 'profile',
        component: Profile,
        title: 'Profile',
      },
      {
        path: 'settings',
        component: Settings,
        title: 'Settings',
      },
      {
        path: 'notification',
        component: Notification,
        title: 'Notification',
      },
    ],
  },
];
