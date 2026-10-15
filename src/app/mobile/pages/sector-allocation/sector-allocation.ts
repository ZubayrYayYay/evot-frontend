import { Component, inject, OnInit, ChangeDetectorRef } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { CommonModule, CurrencyPipe } from '@angular/common';
import { SectorAllocationService } from '../../../shared/services/sector-allocation.service';
import { VotAllocationService } from '../../../shared/services/vot-allocation.service';
import { SectorService } from '../../../shared/services/sector.service';

@Component({
  selector: 'app-sector-allocation',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  providers: [CurrencyPipe],
  templateUrl: './sector-allocation.html',
  styleUrl: './sector-allocation.css',
})
export class SectorAllocation implements OnInit {
  private sectorAllocService = inject(SectorAllocationService);
  private votService = inject(VotAllocationService);
  private sectorService = inject(SectorService);
  private fb = inject(FormBuilder);
  private cdr = inject(ChangeDetectorRef);

  protected readonly Math = Math;

  allocationList: any[] = [];
  votOptions: any[] = [];
  sectors: any[] = [];
  allocationForm!: FormGroup;

  successMessage: string | null = null;
  errorMessage: string | null = null;
  isLoading = false;

  ngOnInit(): void {
    this.initForm();
    this.loadVotOptions();
    this.loadSectorOptions();
    this.loadSectorAllocations();
  }

  initForm(): void {
    this.allocationForm = this.fb.group({
      vot_allocation_id: ['', Validators.required],
      sector_id: ['', Validators.required],
      amount: ['', [Validators.required, Validators.min(0.01)]],
      remarks: ['']
    });
  }

  loadVotOptions(): void {
    this.votService.getVotAllocations(1, 100, '', '').subscribe({
      next: (res: any) => {
        this.votOptions = res.allocations || [];
        this.cdr.detectChanges();
      }
    });
  }

  loadSectorOptions(): void {
    this.sectorService.getSectorsAllTrue().subscribe({
      next: (res: any) => {
        this.sectors = res || [];
        this.cdr.detectChanges();
      }
    });
  }

  loadSectorAllocations(): void {
    this.isLoading = true;
    this.sectorAllocService.getSectorAllocations(1, 100, '', '').subscribe({
      next: (res: any) => {
        this.allocationList = res.allocations || [];
        this.isLoading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error loading sector allocations', err);
        this.isLoading = false;
        this.cdr.detectChanges();
      }
    });
  }

  onSubmit(): void {
    if (this.allocationForm.invalid) return;

    this.isLoading = true;
    this.errorMessage = null;
    const payload = this.allocationForm.value;

    this.sectorAllocService.createSectorAllocation(payload).subscribe({
      next: () => {
        this.successMessage = 'Peruntukan Sektor berjaya diagihkan!';
        this.allocationForm.reset({ vot_allocation_id: '', sector_id: '' });
        this.loadSectorAllocations();
        this.loadVotOptions(); // refresh balances
        this.isLoading = false;
        setTimeout(() => {
          this.successMessage = null;
          this.cdr.detectChanges();
        }, 3000);
      },
      error: (err) => {
        this.errorMessage = err.error?.error || 'Ralat semasa membuat agihan sektor.';
        this.isLoading = false;
        this.cdr.detectChanges();
      }
    });
  }

  deleteAllocation(id: number): void {
    if (confirm('Adakah anda pasti mahu memadam peruntukan sektor ini? Dana akan dikembalikan ke VOT asal.')) {
      this.sectorAllocService.deleteSectorAllocation(id).subscribe({
        next: () => {
          this.successMessage = 'Peruntukan sektor berjaya dipadam.';
          this.loadSectorAllocations();
          this.loadVotOptions();
          setTimeout(() => {
            this.successMessage = null;
            this.cdr.detectChanges();
          }, 3000);
        },
        error: (err) => {
          alert(err.error?.error || 'Gagal memadam peruntukan sektor.');
        }
      });
    }
  }
}
