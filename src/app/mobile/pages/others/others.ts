import { I18N_IMPORTS } from '../../../shared/i18n/i18n';
import { AuthService } from '../../../shared/services/auth.service';
import { Component, inject } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  bootstrapBank,
  bootstrapDiagram3,
  bootstrapFileEarmarkText,
  bootstrapGear,
  bootstrapGrid,
  bootstrapJournalText,
  bootstrapPeople,
  bootstrapPersonCircle,
  bootstrapShieldLock,
  bootstrapSpeedometer2,
  bootstrapWallet2,
  bootstrapPower,
} from '@ng-icons/bootstrap-icons';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-others',
  imports: [...I18N_IMPORTS, NgIcon, RouterLink],
  providers: [
    provideIcons({
      bootstrapSpeedometer2,
      bootstrapGear,
      bootstrapBank,
      bootstrapWallet2,
      bootstrapDiagram3,
      bootstrapFileEarmarkText,
      bootstrapGrid,
      bootstrapPeople,
      bootstrapShieldLock,
      bootstrapJournalText,
      bootstrapPersonCircle,
      bootstrapPower,
    }),
  ],
  templateUrl: './others.html',
  styleUrl: './others.css',
})
export class Others {
  readonly auth = inject(AuthService);
  get visibleItems() {
    return this.otherItems.filter((item) => this.visible(item.link));
  }
  visibleChildren(items: { name: string; link: string }[]) {
    return items.filter((item) => this.visible(item.link));
  }
  visible(link: string | null) {
    return !link || this.auth.canVisit(link);
  }
  otherItems = [
    { name: 'Expenditure', icon: 'bootstrapWallet2', link: '/mobile/others/expenditures' },
    { name: 'Reports', icon: 'bootstrapJournalText', link: '/mobile/others/reports' },
    { name: 'Master Fund', icon: 'bootstrapBank', link: '/mobile/others/master-fund' },
    // { name: 'Fund Management', icon: 'bootstrapWallet2', link: '/mobile/others/fund-management' },
    { name: 'Sector Management', icon: 'bootstrapGrid', link: '/mobile/others/sector-management' },
    { name: 'User Management', icon: 'bootstrapPeople', link: '/mobile/others/user-management' },
    {
      name: 'Role Management',
      icon: 'bootstrapShieldLock',
      link: '/mobile/others/role-management',
    },
    { name: 'Activity Log', icon: 'bootstrapJournalText', link: '/mobile/others/activity-log' },
    { name: 'Profile', icon: 'bootstrapPersonCircle', link: '/mobile/others/profile' },
    { name: 'Settings', icon: 'bootstrapGear', link: '/mobile/others/settings' },
    { name: 'Log Out', icon: 'bootstrapPower', link: null },
  ];

  openLogoutModal() {
    const modal = document.getElementById('logoutMobileModal') as HTMLDialogElement;
    if (modal) {
      modal.showModal();
    }
  }
}
