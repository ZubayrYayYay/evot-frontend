import { I18N_IMPORTS } from '../../../shared/i18n/i18n';
import { Component, inject } from '@angular/core';
import { Dock } from '../dock/dock';
import { Header } from '../header/header';
import { Router, RouterOutlet } from '@angular/router';
import { Modal } from '../../../shared/component/modal/modal';
import { AuthService } from '../../../shared/services/auth.service';

@Component({
  selector: 'app-layout',
  imports: [...I18N_IMPORTS, Dock, Header, RouterOutlet, Modal],
  templateUrl: './layout.html',
  styleUrl: './layout.css',
})
export class Layout {
  private authService = inject(AuthService);
  private router = inject(Router);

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
  }
}
