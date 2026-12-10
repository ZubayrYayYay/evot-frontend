import { I18N_IMPORTS, I18n } from '../../../shared/i18n/i18n';
import { CanDirective } from '../../../shared/directives/can.directive';
import { Component, DestroyRef, computed, inject, OnInit, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, catchError, of, switchMap } from 'rxjs';
import { DashboardData, DashboardService } from '../../../shared/services/dashboard.service';
import { AuthService } from '../../../shared/services/auth.service';
import { OfficialPdfService } from '../../../shared/services/official-pdf.service';
import { ThemeService } from '../../../shared/services/theme.service';
import {
  EchartComponent,
  EchartOption,
  echartPalette,
} from '../../../shared/components/echart/echart';

const MONTH_LABELS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

@Component({
  selector: 'app-dashboard',
  imports: [...I18N_IMPORTS, CanDirective, RouterLink, EchartComponent],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
})
export class Dashboard implements OnInit {
  private service = inject(DashboardService);
  private destroyRef = inject(DestroyRef);
  private router = inject(Router);
  readonly auth = inject(AuthService);
  private pdf = inject(OfficialPdfService);
  private theme = inject(ThemeService);
  readonly pdfExporting = signal(false);
  private i18n = inject(I18n);
  private refresh = new Subject<void>();
  readonly year = signal(new Date().getFullYear());
  readonly data = signal<DashboardData | null>(null);
  readonly loading = signal(true);
  readonly error = signal('');

  readonly budgetMixOption = computed<EchartOption | null>(() => {
    const overview = this.data();
    if (!overview) return null;
    const p = echartPalette(this.theme.dark());
    const showExpenditure = this.auth.expenditureEnabled();
    const unallocated = Math.max(0, Number(overview.summary.unallocated ?? 0));
    const allocated = Math.max(0, Number(overview.summary.allocated ?? 0));
    const committed = Math.max(0, Number(overview.summary.committed ?? 0));
    const paid = showExpenditure ? Math.max(0, Number(overview.summary.paid ?? 0)) : 0;
    const unpaidCommitment = Math.max(0, committed - paid);
    const freeAllocated = Math.max(0, allocated - committed);

    if (unallocated + freeAllocated + unpaidCommitment + paid <= 0) {
      return null;
    }

    const pieData = showExpenditure
      ? [
          { name: this.i18n.t('Actual Paid'), value: Number(paid.toFixed(2)), itemStyle: { color: p.success } },
          { name: this.i18n.t('Unpaid Commitments'), value: Number(unpaidCommitment.toFixed(2)), itemStyle: { color: p.warning } },
          { name: this.i18n.t('Available Allocated'), value: Number(freeAllocated.toFixed(2)), itemStyle: { color: p.secondary } },
          { name: this.i18n.t('Unallocated Pool'), value: Number(unallocated.toFixed(2)), itemStyle: { color: p.neutral } },
        ]
      : [
          { name: this.i18n.t('Committed'), value: Number(committed.toFixed(2)), itemStyle: { color: p.warning } },
          { name: this.i18n.t('Available Allocated'), value: Number(freeAllocated.toFixed(2)), itemStyle: { color: p.secondary } },
          { name: this.i18n.t('Unallocated Pool'), value: Number(unallocated.toFixed(2)), itemStyle: { color: p.neutral } },
        ];

    return {
      tooltip: {
        trigger: 'item',
        backgroundColor: p.tooltipBg,
        borderColor: p.tooltipBorder,
        textStyle: { color: p.text },
        formatter: '{b}: RM {c} ({d}%)',
      },
      legend: {
        bottom: 0,
        textStyle: { color: p.muted, fontSize: 11 },
      },
      series: [
        {
          type: 'pie',
          radius: ['46%', '72%'],
          center: ['50%', '44%'],
          label: { show: false },
          itemStyle: { borderRadius: 6, borderWidth: 2, borderColor: 'transparent' },
          data: pieData.filter((d) => d.value > 0),
        },
      ],
    };
  });

  readonly monthlyTrendOption = computed<EchartOption | null>(() => {
    const overview = this.data();
    const monthly = overview?.monthly_expenditure ?? [];
    if (monthly.length === 0) return null;
    const p = echartPalette(this.theme.dark());

    return {
      tooltip: {
        trigger: 'axis',
        backgroundColor: p.tooltipBg,
        borderColor: p.tooltipBorder,
        textStyle: { color: p.text },
      },
      grid: { left: 12, right: 16, top: 20, bottom: 12, containLabel: true },
      xAxis: {
        type: 'category',
        data: MONTH_LABELS,
        axisLabel: { color: p.muted },
      },
      yAxis: {
        type: 'value',
        axisLabel: {
          color: p.muted,
          formatter: (val: number) => `RM ${(val / 1000).toFixed(0)}k`,
        },
        splitLine: { lineStyle: { color: p.splitLine } },
      },
      series: [
        {
          name: this.i18n.t('Expenditure'),
          type: 'line',
          smooth: true,
          symbol: 'circle',
          symbolSize: 7,
          itemStyle: { color: p.primary },
          lineStyle: { width: 3, color: p.primary },
          areaStyle: { color: 'rgba(212, 154, 26, 0.16)' },
          data: monthly.map((m) => Number(m.amount)),
        },
      ],
    };
  });

  readonly departmentsOption = computed<EchartOption | null>(() => {
    const overview = this.data();
    const depts = overview?.top_departments ?? [];
    if (depts.length === 0) return null;
    const p = echartPalette(this.theme.dark());
    const ordered = [...depts].reverse();

    return {
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        backgroundColor: p.tooltipBg,
        borderColor: p.tooltipBorder,
        textStyle: { color: p.text },
      },
      legend: { top: 0, textStyle: { color: p.muted, fontSize: 11 } },
      grid: { left: 10, right: 18, top: 34, bottom: 8, containLabel: true },
      xAxis: {
        type: 'value',
        axisLabel: {
          color: p.muted,
          formatter: (val: number) => `${(val / 1000).toFixed(0)}k`,
        },
        splitLine: { lineStyle: { color: p.splitLine } },
      },
      yAxis: {
        type: 'category',
        data: ordered.map((d) => d.shortform),
        axisLabel: { color: p.text, fontWeight: 600 },
      },
      series: [
        {
          name: this.i18n.t('Allocated'),
          type: 'bar',
          itemStyle: { color: p.secondary, borderRadius: [0, 3, 3, 0] },
          data: ordered.map((d) => Number(d.allocated)),
        },
        {
          name: this.i18n.t('Committed'),
          type: 'bar',
          itemStyle: { color: p.warning, borderRadius: [0, 3, 3, 0] },
          data: ordered.map((d) => Number(d.committed)),
        },
        ...(this.auth.expenditureEnabled()
          ? [
              {
                name: this.i18n.t('Paid'),
                type: 'bar' as const,
                itemStyle: { color: p.success, borderRadius: [0, 3, 3, 0] },
                data: ordered.map((d) => Number(d.paid)),
              },
            ]
          : []),
      ],
    };
  });

  readonly votBreakdownOption = computed<EchartOption | null>(() => {
    const overview = this.data();
    const vots = overview?.vot_breakdown ?? [];
    if (vots.length === 0) return null;
    const p = echartPalette(this.theme.dark());

    return {
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        backgroundColor: p.tooltipBg,
        borderColor: p.tooltipBorder,
        textStyle: { color: p.text },
      },
      legend: { top: 0, textStyle: { color: p.muted, fontSize: 11 } },
      grid: { left: 12, right: 14, top: 34, bottom: 16, containLabel: true },
      xAxis: {
        type: 'category',
        data: vots.map((v) => v.vot_code),
        axisLabel: { color: p.muted },
      },
      yAxis: {
        type: 'value',
        axisLabel: {
          color: p.muted,
          formatter: (val: number) => `RM ${(val / 1000).toFixed(0)}k`,
        },
        splitLine: { lineStyle: { color: p.splitLine } },
      },
      series: [
        {
          name: this.i18n.t('VOT Budget'),
          type: 'bar',
          itemStyle: { color: p.primary, borderRadius: [3, 3, 0, 0] },
          data: vots.map((v) => Number(v.allocated)),
        },
        {
          name: this.i18n.t('Assigned'),
          type: 'bar',
          itemStyle: { color: p.secondary, borderRadius: [3, 3, 0, 0] },
          data: vots.map((v) => Number(v.assigned)),
        },
        ...(this.auth.expenditureEnabled()
          ? [
              {
                name: this.i18n.t('Paid'),
                type: 'bar' as const,
                itemStyle: { color: p.success, borderRadius: [3, 3, 0, 0] },
                data: vots.map((v) => Number(v.paid)),
              },
            ]
          : []),
      ],
    };
  });

  get years() {
    return [...new Set([this.year(), ...(this.data()?.years ?? []).map(Number)])].sort(
      (a, b) => b - a,
    );
  }
  get masterLink() {
    return this.router.url.startsWith('/mobile') ? '/mobile/others/master-fund' : '/master-fund';
  }
  get applicationsLink() {
    return this.router.url.startsWith('/mobile') ? '/mobile/fund-application' : '/fund-application';
  }
  get financialYearsLink() {
    return this.router.url.startsWith('/mobile')
      ? '/mobile/others/financial-years'
      : '/financial-years';
  }

  ngOnInit() {
    this.refresh
      .pipe(
        switchMap(() => {
          this.loading.set(true);
          this.error.set('');
          return this.service.getDashboard(this.year()).pipe(
            catchError((error) => {
              this.error.set(
                error.status === 403
                  ? 'You do not have access to the institution dashboard.'
                  : 'Could not load the dashboard. Please try again.',
              );
              return of(null);
            }),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((data) => {
        this.data.set(data);
        this.loading.set(false);
      });
    this.reload();
  }
  reload() {
    this.refresh.next();
  }
  changeYear(value: string) {
    this.year.set(Number(value));
    this.reload();
  }
  percentage(allocated: string, total: string) {
    return Number(total) > 0
      ? Math.max(0, Math.min(100, (Number(allocated) / Number(total)) * 100))
      : 0;
  }

  async downloadPdf() {
    const overview = this.data();
    if (!overview || this.pdfExporting()) return;
    this.pdfExporting.set(true);
    try {
      await this.pdf.downloadDashboardSummary(overview, this.auth.user()?.name);
    } finally {
      this.pdfExporting.set(false);
    }
  }
}
