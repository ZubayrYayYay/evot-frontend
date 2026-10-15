import { I18N_IMPORTS } from '../../shared/i18n/i18n';
import { ThemeService } from '../../shared/services/theme.service';
import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-layout',
  imports: [...I18N_IMPORTS, RouterOutlet],
  templateUrl: './layout.html',
  styleUrl: './layout.css',
})
export class Layout {
  readonly theme = inject(ThemeService);
}
