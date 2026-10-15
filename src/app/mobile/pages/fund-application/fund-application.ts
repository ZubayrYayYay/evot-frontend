import { Component, inject, OnInit, ChangeDetectorRef } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { CommonModule, CurrencyPipe } from '@angular/common';
import { FundApplicationService } from '../../../shared/services/fund-application.service';
import { SectorAllocationService } from '../../../shared/services/sector-allocation.service';

@Component({
  selector: 'app-fund-application',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  providers: [CurrencyPipe],
  templateUrl: './fund-application.html',
  styleUrl: './fund-application.css',
})
export class FundApplication implements OnInit {
  private appService = inject(FundApplicationService);
  private sectorAllocService = inject(SectorAllocationService);
  private fb = inject(FormBuilder);
  private cdr = inject(ChangeDetectorRef);

  applications: any[] = [];
  availablePools: any[] = [];
  applicationForm!: FormGroup;
  reviewForm!: FormGroup;

  isAdmin = false;
  isLoading = false;
  selectedFile: File | null = null;
  activeAppForReview: any = null;

  successMessage: string | null = null;
  errorMessage: string | null = null;

  ngOnInit(): void {
    this.checkUserRole();
    this.initForms();
    this.loadApplications();
    this.loadSectorPoolOptions();
  }

  checkUserRole(): void {
    const userString = localStorage.getItem('user_profile');
    if (userString) {
      const user = JSON.parse(userString);
      this.isAdmin = user.role === 'admin';
    }
  }

  initForms(): void {
    this.applicationForm = this.fb.group({
      sector_allocation_id: ['', Validators.required],
      title: ['', [Validators.required, Validators.maxLength(255)]],
      justification: ['', Validators.required],
      requested_amount: ['', [Validators.required, Validators.min(0.01)]]
    });

    this.reviewForm = this.fb.group({
      status: ['approved', Validators.required],
      reviewer_remarks: ['']
    });
  }

  loadApplications(): void {
    this.isLoading = true;
    this.appService.getApplications(1, 100, '', '').subscribe({
      next: (res) => {
        this.applications = res.applications || [];
        this.isLoading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error loading applications', err);
        this.isLoading = false;
        this.cdr.detectChanges();
      }
    });
  }

  loadSectorPoolOptions(): void {
    this.sectorAllocService.getSectorAllocations(1, 100, '').subscribe({
      next: (res) => {
        this.availablePools = res.allocations || [];
        this.cdr.detectChanges();
      }
    });
  }

  onFileChange(event: any): void {
    if (event.target.files.length > 0) {
      this.selectedFile = event.target.files[0];
    }
  }

  openReview(app: any): void {
    if (!this.isAdmin) return;
    this.activeAppForReview = app;
    this.reviewForm.reset({ status: 'approved', reviewer_remarks: '' });
  }

  closeReview(): void {
    this.activeAppForReview = null;
  }

  onSubmitApplication(): void {
    if (this.applicationForm.invalid) return;

    this.isLoading = true;
    this.errorMessage = null;

    const formData = new FormData();
    const rawValues = this.applicationForm.value;

    formData.append('sector_allocation_id', rawValues.sector_allocation_id);
    formData.append('title', rawValues.title);
    formData.append('justification', rawValues.justification);
    formData.append('requested_amount', rawValues.requested_amount);

    if (this.selectedFile) {
      formData.append('document', this.selectedFile);
    }

    this.appService.submitApplication(formData).subscribe({
      next: () => {
        this.successMessage = 'Permohonan dana berjaya dihantar!';
        this.applicationForm.reset({ sector_allocation_id: '' });
        this.selectedFile = null;
        this.loadApplications();
        this.loadSectorPoolOptions(); // refresh balances
        this.isLoading = false;
        setTimeout(() => {
          this.successMessage = null;
          this.cdr.detectChanges();
        }, 3000);
      },
      error: (err) => {
        this.errorMessage = err.error?.error || 'Ralat semasa menghantar permohonan.';
        this.isLoading = false;
        this.cdr.detectChanges();
      }
    });
  }

  onSubmitReview(): void {
    if (this.reviewForm.invalid || !this.activeAppForReview) return;

    this.isLoading = true;
    this.errorMessage = null;

    this.appService.reviewApplication(this.activeAppForReview.id, this.reviewForm.value).subscribe({
      next: () => {
        this.successMessage = 'Keputusan ulasan berjaya dikemaskini!';
        this.closeReview();
        this.loadApplications();
        this.loadSectorPoolOptions();
        this.isLoading = false;
        setTimeout(() => {
          this.successMessage = null;
          this.cdr.detectChanges();
        }, 3000);
      },
      error: (err) => {
        this.errorMessage = err.error?.error || 'Ralat semasa mengemaskini ulasan.';
        this.isLoading = false;
        this.cdr.detectChanges();
      }
    });
  }
}
