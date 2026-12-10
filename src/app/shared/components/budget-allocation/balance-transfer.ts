import { HttpClient } from '@angular/common/http';
import { Component, ElementRef, ViewChild, inject, output, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { AllocationRow, budgetError, cents, moneyPattern } from '../../budget-ui';
import { I18N_IMPORTS } from '../../i18n/i18n';
import { AuthService } from '../../services/auth.service';

interface Destination {
  id: number;
  label: string;
}

interface TransferOptions {
  context: string;
  available: string;
  destinations: Destination[];
}

@Component({
  selector: 'app-balance-transfer',
  imports: [...I18N_IMPORTS, ReactiveFormsModule],
  templateUrl: './balance-transfer.html',
  styleUrl: '../budget-workspace.css',
})
export class BalanceTransfer {
  private http = inject(HttpClient);
  private fb = inject(FormBuilder);
  readonly auth = inject(AuthService);
  private endpoint = '';
  private requestId = '';
  @ViewChild('dialog', { static: true }) dialog!: ElementRef<HTMLDialogElement>;
  readonly moved = output<void>();
  readonly source = signal<AllocationRow | null>(null);
  readonly options = signal<TransferOptions | null>(null);
  readonly isVot = signal(false);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly error = signal('');
  readonly retrying = signal(false);
  readonly form = this.fb.nonNullable.group({
    destination_id: ['', Validators.required],
    amount: ['', [Validators.required, Validators.pattern(moneyPattern), Validators.min(0.01)]],
    reason: ['', [Validators.required, Validators.maxLength(500)]],
  });

  get destination() {
    return this.options()?.destinations.find(
      (option) => String(option.id) === this.form.controls.destination_id.value,
    );
  }

  get validAmount() {
    const amount = cents(this.form.controls.amount.value);
    return amount > 0 && (this.auth.allowNegativeBalances() || amount <= cents(this.options()?.available));
  }

  get remaining() {
    return (cents(this.options()?.available) - cents(this.form.controls.amount.value)) / 100;
  }

  open(row: AllocationRow, isVot: boolean) {
    this.source.set(row);
    this.isVot.set(isVot);
    this.endpoint = '/api/' + (isVot ? 'vot' : 'sector') + '-allocations/' + row.id;
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
    this.requestId = [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join('-');
    this.form.reset();
    this.retrying.set(false);
    this.dialog.nativeElement.showModal();
    void this.loadOptions();
  }

  async loadOptions() {
    this.options.set(null);
    this.loading.set(true);
    this.error.set('');
    try {
      this.options.set(await firstValueFrom(this.http.get<TransferOptions>(this.endpoint + '/transfer-options')));
    } catch (error) {
      this.error.set(budgetError(error, 'Could not load transfer destinations.'));
    } finally {
      this.loading.set(false);
    }
  }

  close(event?: Event) {
    event?.preventDefault();
    if (!this.saving() && !this.loading()) {
      this.dialog.nativeElement.close();
    }
  }

  async submit() {
    const data = this.form.getRawValue();
    if (this.saving() || this.form.invalid || !this.validAmount || !this.destination || !data.reason.trim()) return;
    this.saving.set(true);
    this.error.set('');
    try {
      await firstValueFrom(this.http.post(this.endpoint + '/transfers', {
        ...data, reason: data.reason.trim(), request_id: this.requestId,
      }));
      this.dialog.nativeElement.close();
      this.moved.emit();
    } catch (error: any) {
      if (error.status === 422) {
        this.retrying.set(false);
        await this.loadOptions();
      } else if (!error.status || error.status >= 500) {
        this.retrying.set(true);
        this.error.set('The transfer could not be confirmed. Retry to check the same request.');
        return;
      }
      this.error.set(budgetError(error, 'Could not complete the transfer.'));
    } finally {
      this.saving.set(false);
    }
  }
}
