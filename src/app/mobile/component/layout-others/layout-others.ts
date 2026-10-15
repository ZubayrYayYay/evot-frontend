import { I18N_IMPORTS } from '../../../shared/i18n/i18n';
import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { HeaderOthers } from '../header-others/header-others';

@Component({
  selector: 'app-layout-others',
  imports: [...I18N_IMPORTS, RouterOutlet, HeaderOthers],
  templateUrl: './layout-others.html',
  styleUrl: './layout-others.css',
})
export class LayoutOthers {}
