import { AuthService } from '../../../shared/services/auth.service';
import { Component, inject, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule, CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ProfileService } from '../../../shared/services/profile.service';
import { MasterFundService } from '../../../shared/services/master-fund.service';
import { FundApplicationService } from '../../../shared/services/fund-application.service';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, RouterLink],
  providers: [CurrencyPipe],
  templateUrl: './home.html',
  styleUrl: './home.css',
})
export class Home implements OnInit {
  private profileService = inject(ProfileService);
  private auth = inject(AuthService);
  private masterFundService = inject(MasterFundService);
  private appService = inject(FundApplicationService);
  private cdr = inject(ChangeDetectorRef);

  userName = 'User';
  userInitials = 'U';
  totalSiling = 0;
  totalAllocated = 0;
  totalRemaining = 0;
  allocatedPercent = 0;
  recentApplications: any[] = [];
  isLoading = true;

  ngOnInit(): void {
    this.loadProfile();
    this.loadDashboardData();
  }

  loadProfile(): void {
    this.profileService.getProfile().subscribe({
      next: (profile) => {
        if (profile && profile.user && profile.user.name) {
          this.userName = profile.user.name;
          this.userInitials = profile.user.name
            .split(' ')
            .map((n: string) => n[0])
            .join('')
            .slice(0, 2)
            .toUpperCase();
        }
        this.cdr.detectChanges();
      },
      error: () => {
        const user = this.auth.user();
        if (user) {
          this.userName = user.name || 'User';
          this.userInitials = this.userName
            .split(' ')
            .map((n: string) => n[0])
            .join('')
            .slice(0, 2)
            .toUpperCase();
        }
        this.cdr.detectChanges();
      }
    });
  }

  loadDashboardData(): void {
    this.isLoading = true;

    // Load Master Funds
    this.masterFundService.getFunds(1, 100, '').subscribe({
      next: (res: any) => {
        const funds = res.funds || [];
        this.totalSiling = funds.reduce((acc: number, f: any) => acc + Number(f.total_amount || 0), 0);
        this.totalAllocated = funds.reduce((acc: number, f: any) => acc + Number(f.allocated_amount || 0), 0);
        this.totalRemaining = funds.reduce((acc: number, f: any) => acc + Number(f.remaining_balance || 0), 0);

        if (this.totalSiling > 0) {
          this.allocatedPercent = Math.round((this.totalAllocated / this.totalSiling) * 100);
        } else {
          this.allocatedPercent = 0;
        }
        this.isLoading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error loading master funds for mobile dashboard', err);
        this.isLoading = false;
        this.cdr.detectChanges();
      }
    });

    // Load recent applications
    this.appService.getApplications(1, 5, '', '').subscribe({
      next: (res: any) => {
        this.recentApplications = res.applications || [];
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error loading recent applications for mobile dashboard', err);
      }
    });
  }
}
