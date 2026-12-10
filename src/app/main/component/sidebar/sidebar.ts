import { I18N_IMPORTS } from '../../../shared/i18n/i18n';
import { AuthService } from '../../../shared/services/auth.service';
import { Component, inject } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  bootstrapBank,
  bootstrapCalendar3,
  bootstrapDiagram3,
  bootstrapFileEarmarkText,
  bootstrapGear,
  bootstrapGrid,
  bootstrapJournalText,
  bootstrapPeople,
  bootstrapPersonCircle,
  bootstrapReceipt,
  bootstrapShieldLock,
  bootstrapSpeedometer2,
  bootstrapPower,
} from '@ng-icons/bootstrap-icons';
import { RouterLink, RouterLinkActive } from '@angular/router';

@Component({
  selector: 'app-sidebar',
  imports: [...I18N_IMPORTS, NgIcon, RouterLink, RouterLinkActive],
  providers: [
    provideIcons({
      bootstrapSpeedometer2,
      bootstrapCalendar3,
      bootstrapGear,
      bootstrapBank,
      bootstrapDiagram3,
      bootstrapFileEarmarkText,
      bootstrapGrid,
      bootstrapPeople,
      bootstrapShieldLock,
      bootstrapJournalText,
      bootstrapReceipt,
      bootstrapPersonCircle,
      bootstrapPower,
    }),
  ],
  templateUrl: './sidebar.html',
  styleUrl: './sidebar.css',
})
export class Sidebar {
  readonly auth = inject(AuthService);
  get visibleItems() {
    return this.sidebarItems
      .filter((item) => this.visible(item.link))
      .map((item) =>
        item.child
          ? { ...item, link: this.visibleChildren(item.child)[0]?.link ?? item.link }
          : item,
      );
  }
  visibleChildren(items: { name: string; link: string }[]) {
    return items.filter((item) => this.visible(item.link));
  }
  visible(link: string | null) {
    return !link || this.auth.canVisit(link);
  }
  sidebarItems = [
    { name: 'Dashboard', icon: 'bootstrapSpeedometer2', link: '/dashboard' },
    { name: 'Financial Years', icon: 'bootstrapCalendar3', link: '/financial-years' },
    { name: 'Master Fund', icon: 'bootstrapBank', link: '/master-fund' },
    {
      name: 'Allocation',
      icon: 'bootstrapDiagram3',
      link: '/allocation',
      child: [
        { name: 'VOT budgets', link: '/allocation/vot' },
        { name: 'Departments', link: '/allocation/sector' },
      ],
    },
    { name: 'Fund Application', icon: 'bootstrapFileEarmarkText', link: '/fund-application' },
    { name: 'Expenditure', icon: 'bootstrapReceipt', link: '/expenditures' },
    { name: 'Reports', icon: 'bootstrapJournalText', link: '/reports' },
    { name: 'Sector Management', icon: 'bootstrapGrid', link: '/sector-management' },
    { name: 'User Management', icon: 'bootstrapPeople', link: '/user-management' },
    { name: 'Role Management', icon: 'bootstrapShieldLock', link: '/role-management' },
    { name: 'Activity Log', icon: 'bootstrapJournalText', link: '/activity-log' },
    { name: 'Profile', icon: 'bootstrapPersonCircle', link: '/profile' },
    { name: 'Settings', icon: 'bootstrapGear', link: '/settings' },
    { name: 'Log Out', icon: 'bootstrapPower', link: null },
  ];

  openLogoutModal() {
    const modal = document.getElementById('logoutModal') as HTMLDialogElement;
    if (modal) {
      modal.showModal();
    }
  }
}
