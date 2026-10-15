import { Component, inject, OnInit, ChangeDetectorRef } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { CommonModule, CurrencyPipe } from '@angular/common';
import { VotAllocationService } from '../../../shared/services/vot-allocation.service';
import { MasterFundService } from '../../../shared/services/master-fund.service';

@Component({
  selector: 'app-vot-allocation',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  providers: [CurrencyPipe],
  templateUrl: './vot-allocation.html',
  styleUrl: './vot-allocation.css',
})
export class VotAllocation implements OnInit {
  private votService = inject(VotAllocationService);
  private masterFundService = inject(MasterFundService);
  private fb = inject(FormBuilder);
  private cdr = inject(ChangeDetectorRef);

  protected readonly Math = Math;

  votList: any[] = [];
  masterFunds: any[] = [];
  votForm!: FormGroup;

  successMessage: string | null = null;
  errorMessage: string | null = null;
  isLoading = false;

  ngOnInit(): void {
    this.initForm();
    this.loadMasterFunds();
    this.loadVotItems();
  }

  initForm(): void {
    this.votForm = this.fb.group({
      master_fund_id: ['', [Validators.required]],
      vot_code: ['', [Validators.required]],
      name: ['', [Validators.required, Validators.minLength(3)]],
      amount: ['', [Validators.required, Validators.min(0.01)]],
      notes: ['']
    });
  }

  loadMasterFunds(): void {
    this.masterFundService.getFunds(1, 100, '').subscribe({
      next: (res: any) => {
        this.masterFunds = res.funds || [];
        this.cdr.detectChanges();
      },
      error: (err) => console.error('Error loading master funds for mobile VOT', err)
    });
  }

  loadVotItems(): void {
    this.isLoading = true;
    this.votService.getVotAllocations(1, 50, '', '').subscribe({
      next: (res: any) => {
        this.votList = res.allocations || [];
        this.isLoading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error loading VOT allocations', err);
        this.isLoading = false;
        this.cdr.detectChanges();
      }
    });
  }

  onSubmit(): void {
    if (this.votForm.invalid) return;

    this.isLoading = true;
    this.errorMessage = null;
    const payload = this.votForm.value;

    this.votService.createVot(payload).subscribe({
      next: () => {
        this.successMessage = 'Agihan Kod VOT berjaya didaftarkan!';
        this.votForm.reset({ master_fund_id: '', vot_code: '' });
        this.loadVotItems();
        this.loadMasterFunds(); // refresh balances
        this.isLoading = false;
        setTimeout(() => {
          this.successMessage = null;
          this.cdr.detectChanges();
        }, 3000);
      },
      error: (err) => {
        this.errorMessage = err.error?.error || 'Ralat semasa membuat agihan.';
        this.isLoading = false;
        this.cdr.detectChanges();
      }
    });
  }

  deleteVot(id: number): void {
    if (confirm('Adakah anda pasti mahu memadam agihan VOT ini? Peruntukan akan dikembalikan ke dana utama.')) {
      this.votService.deleteVot(id).subscribe({
        next: () => {
          this.successMessage = 'Agihan VOT berjaya dipadam.';
          this.loadVotItems();
          this.loadMasterFunds();
          setTimeout(() => {
            this.successMessage = null;
            this.cdr.detectChanges();
          }, 3000);
        },
        error: (err) => {
          alert(err.error?.error || 'Gagal memadam agihan VOT.');
        }
      });
    }
  }
}
