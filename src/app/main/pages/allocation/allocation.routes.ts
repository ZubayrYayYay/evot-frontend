import { Routes } from '@angular/router';
import { Vot } from './vot/vot';
import { Sector } from './sector/sector';

export const allocationRoutes: Routes = [
  {
    path: 'allocation',
    children: [
      {
        path: '',
        redirectTo: 'vot',
        pathMatch: 'full',
      },
      {
        path: 'vot',
        component: Vot,
        title: 'VOT Allocation',
      },
      {
        path: 'sector',
        component: Sector,
        title: 'Sector Allocation',
      },
    ],
  },
];
