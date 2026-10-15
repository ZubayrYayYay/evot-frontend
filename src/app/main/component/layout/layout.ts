import { I18N_IMPORTS } from '../../../shared/i18n/i18n';
import { ThemeToggle } from '../../../shared/components/theme-toggle';
import { NotificationBell } from '../../../shared/components/notification-bell';
import { Component, inject, ChangeDetectorRef } from '@angular/core';
import { Router } from '@angular/router';
import { RouterOutlet } from '@angular/router';
import { Sidebar } from '../sidebar/sidebar';
import { Header } from '../header/header';
import { Modal } from '../../../shared/component/modal/modal';
import { AuthService } from '../../../shared/services/auth.service';

@Component({
  selector: 'app-layout',
  imports: [...I18N_IMPORTS, ThemeToggle, NotificationBell, RouterOutlet, Sidebar, Header, Modal],
  templateUrl: './layout.html',
  styleUrl: './layout.css',
})
export class Layout {
  private authService = inject(AuthService);
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);

  logoutModalButtons = [
    { text: 'Cancel', action: () => {}, class: 'btn-ghost' },
    {
      text: 'Logout',
      action: () => {
        this.performLogout();
      },
      class: 'btn-error',
    },
  ];

  performLogout() {
    this.authService.logout().subscribe({
      next: () => this.router.navigate(['/login']),
      error: () => window.alert('Logout failed. Please check your connection and try again.'),
    });
    this.cdr.detectChanges();
  }
}
