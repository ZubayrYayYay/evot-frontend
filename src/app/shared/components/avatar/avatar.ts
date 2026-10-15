import { TranslatePipe } from '../../i18n/i18n';
import { Component, Input, OnChanges, OnDestroy, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Subscription } from 'rxjs';
import { APP_RUNTIME } from '../../services/runtime';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { bootstrapPerson } from '@ng-icons/bootstrap-icons';
@Component({
  selector: 'app-avatar',
  imports: [TranslatePipe, NgIcon],
  providers: [provideIcons({ bootstrapPerson })],
  template: `<span
    [attr.role]="!src || failed() ? 'img' : null"
    [attr.aria-label]="!src || failed() ? ('Default profile icon' | t) : null"
    class="inline-flex overflow-hidden rounded-full items-center justify-center bg-base-300 text-base-content shrink-0"
    [style.width.px]="size"
    [style.height.px]="size"
  >
    @if (imageSrc() && !failed()) {
      <img
        [src]="imageSrc()"
        [alt]="'Profile photo of {0}' | t: [name]"
        class="w-full h-full object-cover"
        (error)="failed.set(true)"
      />
    } @else {
      <ng-icon name="bootstrapPerson" [size]="size * 0.55 + 'px'" aria-hidden="true" />
    }
  </span>`,
})
export class Avatar implements OnChanges, OnDestroy {
  @Input() src: string | null | undefined;
  @Input() name = 'User';
  @Input() size = 44;
  readonly failed = signal(false);
  readonly imageSrc = signal<string | null>(null);
  private runtime = inject(APP_RUNTIME);
  private http = inject(HttpClient, { optional: true });
  private request?: Subscription;
  private blobUrl?: string;
  ngOnChanges() {
    this.request?.unsubscribe();
    if (this.blobUrl) URL.revokeObjectURL(this.blobUrl);
    this.blobUrl = undefined;
    this.failed.set(false);
    this.imageSrc.set(null);
    if (this.runtime.native && this.src?.startsWith('/api/') && this.http) {
      this.request = this.http.get(this.src, { responseType: 'blob' }).subscribe({
        next: (blob) => {
          this.blobUrl = URL.createObjectURL(blob);
          this.imageSrc.set(this.blobUrl);
        },
        error: () => this.failed.set(true),
      });
    } else this.imageSrc.set(this.src ?? null);
  }
  ngOnDestroy() {
    this.request?.unsubscribe();
    if (this.blobUrl) URL.revokeObjectURL(this.blobUrl);
  }
}
