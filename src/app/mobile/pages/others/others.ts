import { I18N_IMPORTS } from '../../../shared/i18n/i18n';
import { AuthService } from '../../../shared/services/auth.service';
import { Avatar } from '../../../shared/components/avatar/avatar';
import { Component, inject } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  bootstrapBank,
  bootstrapCalendar3,
  bootstrapChevronRight,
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
import { RouterLink } from '@angular/router';

interface MenuItem {
  name: string;
  icon: string;
  link: string | null;
}

interface MenuGroup {
  title: string;
  items: MenuItem[];
}

@Component({
  selector: 'app-others',
  imports: [...I18N_IMPORTS, NgIcon, RouterLink, Avatar],
  providers: [
    provideIcons({
      bootstrapSpeedometer2,
      bootstrapCalendar3,
      bootstrapChevronRight,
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
  templateUrl: './others.html',
  styleUrl: './others.css',
})
export class Others {
  readonly auth = inject(AuthService);

  get user() {
    return this.auth.user();
  }

  get visibleItems() {
    return this.otherItems.filter((item) => this.visible(item.link));
  }

  get visibleGroups(): MenuGroup[] {
    return this.groups
      .map((group) => ({
        title: group.title,
        items: group.items.filter((item) => this.visible(item.link)),
      }))
      .filter((group) => group.items.length > 0);
  }

  visibleChildren(items: { name: string; link: string }[]) {
    return items.filter((item) => this.visible(item.link));
  }

  visible(link: string | null) {
    return !link || this.auth.canVisit(link);
  }

  private readonly groups: MenuGroup[] = [
    {
      title: 'Budget & Finance',
      items: [
        { name: 'Expenditure', icon: 'bootstrapReceipt', link: '/mobile/others/expenditures' },
        { name: 'Reports', icon: 'bootstrapJournalText', link: '/mobile/others/reports' },
        { name: 'Financial Years', icon: 'bootstrapCalendar3', link: '/mobile/others/financial-years' },
        { name: 'Master Fund', icon: 'bootstrapBank', link: '/mobile/others/master-fund' },
      ],
    },
    {
      title: 'Administration',
      items: [
        { name: 'Sector Management', icon: 'bootstrapGrid', link: '/mobile/others/sector-management' },
        { name: 'User Management', icon: 'bootstrapPeople', link: '/mobile/others/user-management' },
        { name: 'Role Management', icon: 'bootstrapShieldLock', link: '/mobile/others/role-management' },
        { name: 'Activity Log', icon: 'bootstrapJournalText', link: '/mobile/others/activity-log' },
      ],
    },
    {
      title: 'Account',
      items: [
        { name: 'Profile', icon: 'bootstrapPersonCircle', link: '/mobile/others/profile' },
        { name: 'Settings', icon: 'bootstrapGear', link: '/mobile/others/settings' },
        { name: 'Log Out', icon: 'bootstrapPower', link: null },
      ],
    },
  ];

  otherItems: MenuItem[] = this.groups.flatMap((group) => group.items);

  openLogoutModal() {
    const modal = document.getElementById('logoutMobileModal') as HTMLDialogElement;
    if (modal) {
      modal.showModal();
    }
  }
}
