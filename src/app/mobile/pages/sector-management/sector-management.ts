import { Component, inject, OnInit, ChangeDetectorRef } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { SectorService } from '../../../shared/services/sector.service';

@Component({
  selector: 'app-sector-management',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './sector-management.html',
  styleUrl: './sector-management.css',
})
export class SectorManagement implements OnInit {
  private sectorService = inject(SectorService);
  private fb = inject(FormBuilder);
  private cdr = inject(ChangeDetectorRef);

  sectorsList: any[] = [];
  sectorForm!: FormGroup;

  successMessage: string | null = null;
  errorMessage: string | null = null;
  isLoading = false;

  ngOnInit(): void {
    this.initForm();
    this.loadSectors();
  }

  initForm(): void {
    this.sectorForm = this.fb.group({
      name: ['', [Validators.required, Validators.maxLength(255)]],
      shortform: ['', [Validators.required, Validators.maxLength(50)]],
      description: ['', [Validators.maxLength(1000)]],
      is_active: [true]
    });
  }

  loadSectors(): void {
    this.isLoading = true;
    this.sectorService.getSectors(1, 100, '').subscribe({
      next: (res) => {
        this.sectorsList = res.sectors || [];
        this.isLoading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error(err);
        this.isLoading = false;
        this.cdr.detectChanges();
      }
    });
  }

  onSubmit(): void {
    if (this.sectorForm.invalid) return;

    this.isLoading = true;
    this.errorMessage = null;
    const payload = this.sectorForm.value;

    this.sectorService.createSector(payload).subscribe({
      next: () => {
        this.successMessage = 'Kluster sektor berjaya disimpan!';
        this.sectorForm.reset({ is_active: true });
        this.loadSectors();
        this.isLoading = false;
        setTimeout(() => {
          this.successMessage = null;
          this.cdr.detectChanges();
        }, 3000);
      },
      error: (err) => {
        this.errorMessage = err.error?.error || 'Ralat semasa menyimpan sektor.';
        this.isLoading = false;
        this.cdr.detectChanges();
      }
    });
  }

  deleteSector(id: number): void {
    if (confirm('Adakah anda pasti mahu memadam kluster sektor ini?')) {
      this.sectorService.deleteSector(id).subscribe({
        next: () => {
          this.successMessage = 'Kluster sektor berjaya dipadam.';
          this.loadSectors();
          setTimeout(() => {
            this.successMessage = null;
            this.cdr.detectChanges();
          }, 3000);
        },
        error: (err) => {
          alert(err.error?.error || 'Gagal memadam sektor.');
        }
      });
    }
  }
}
