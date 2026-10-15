import { I18N_IMPORTS } from '../../../shared/i18n/i18n';
import { AuthService } from '../../../shared/services/auth.service';
import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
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
  bootstrapHouse,
  bootstrapThreeDots,
} from '@ng-icons/bootstrap-icons';

@Component({
  selector: 'app-dock',
  imports: [...I18N_IMPORTS, NgIcon, RouterLink, RouterLinkActive],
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
      bootstrapHouse,
      bootstrapThreeDots,
    }),
  ],
  templateUrl: './dock.html',
  styleUrl: './dock.css',
})
export class Dock {
  readonly auth = inject(AuthService);
  get visibleItems() {
    return this.dockItems.filter((item) => this.visible(item.link));
  }
  visibleChildren(items: { name: string; link: string }[]) {
    return items.filter((item) => this.visible(item.link));
  }
  visible(link: string | null) {
    return !link || this.auth.canVisit(link);
  }
  dockItems = [
    { name: 'Home', icon: 'bootstrapHouse', link: '/mobile/home' },
    { name: 'VOT', icon: 'bootstrapDiagram3', link: '/mobile/vot-allocation' },
    { name: 'Sector', icon: 'bootstrapGrid', link: '/mobile/sector-allocation' },
    { name: 'Apply', icon: 'bootstrapFileEarmarkText', link: '/mobile/fund-application' },
    { name: 'Others', icon: 'bootstrapThreeDots', link: '/mobile/others' },
  ];
}
