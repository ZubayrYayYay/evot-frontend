import { authGuard } from '../shared/guards/auth.guard';
import { Routes } from '@angular/router';
import { Layout } from './component/layout/layout';
import { FundApplication } from '../main/pages/fund-application/fund-application';
import { Dashboard } from '../main/pages/dashboard/dashboard';
import { Vot as VotAllocation } from '../main/pages/allocation/vot/vot';
import { Sector as SectorAllocation } from '../main/pages/allocation/sector/sector';
import { Others } from './pages/others/others';
import { LayoutOthers } from './component/layout-others/layout-others';
import { MasterFund } from '../main/pages/master-fund/master-fund';
import { FundManagement } from './pages/fund-management/fund-management';
import { SectorManagement } from '../main/pages/sector-management/sector-management';
import { UserManagement } from '../main/pages/user-management/user-management';
import { RoleManagement } from '../main/pages/role-management/role-management';
import { ActivityLog } from '../main/pages/activity-log/activity-log';
import { Profile } from '../main/pages/profile/profile';
import { Settings } from '../main/pages/settings/settings';
import { Notification } from '../main/pages/notification/notification';

export const mobileRoutes: Routes = [
  {
    path: 'mobile',
    component: Layout,
    canActivateChild: [authGuard],
    children: [
      {
        path: '',
        redirectTo: 'home',
        pathMatch: 'full',
      },
      {
        path: 'home',
        component: Dashboard,
        title: 'Home',
      },
      {
        path: 'vot-allocation',
        component: VotAllocation,
        title: 'VOT Allocation',
      },
      {
        path: 'sector-allocation',
        component: SectorAllocation,
        title: 'Sector Allocation',
      },
      {
        path: 'fund-application',
        component: FundApplication,
        title: 'Fund Application',
      },
      {
        path: 'others',
        component: Others,
        title: 'Others',
      }
    ],
  },
  {
    path: 'mobile/others',
    component: LayoutOthers,
    canActivateChild: [authGuard],
    children: [
      { path: 'expenditures', loadComponent: () => import('../main/pages/expenditures/expenditures').then((m) => m.Expenditures), title: 'Expenditure' },
      { path: 'reports', loadComponent: () => import('../main/pages/reports/reports').then(m => m.Reports), title: 'Financial reports' },
      {
        path: 'financial-years',
        loadComponent: () => import('../main/pages/financial-years/financial-years').then((m) => m.FinancialYears),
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
        path: 'role-management',
        component: RoleManagement,
        title: 'Role Management',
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
    ]
  }
];
