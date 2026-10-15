import { Component, inject, signal } from '@angular/core';
import { ThemeService } from './shared/services/theme.service';
import { RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  readonly theme = inject(ThemeService);
  protected readonly title = signal('eVOT');
}
