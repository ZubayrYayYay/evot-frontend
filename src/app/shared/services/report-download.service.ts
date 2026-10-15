import { Injectable, inject } from '@angular/core';
import { APP_RUNTIME } from './runtime';
@Injectable({ providedIn: 'root' })
export class ReportDownload {
  private runtime = inject(APP_RUNTIME);
  async save(blob: Blob, name: string) {
    if (this.runtime.saveReport) return this.runtime.saveReport(blob, name);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
}
