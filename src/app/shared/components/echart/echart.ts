import {
  Component,
  DestroyRef,
  ElementRef,
  effect,
  inject,
  input,
  viewChild,
} from '@angular/core';
import type { EChartsCoreOption, EChartsType } from 'echarts/core';
import { ThemeService } from '../../services/theme.service';

export type EchartOption = EChartsCoreOption;

type EchartsCoreModule = typeof import('echarts/core');

let echartsPromise: Promise<EchartsCoreModule> | null = null;

function loadEcharts(): Promise<EchartsCoreModule> {
  if (!echartsPromise) {
    echartsPromise = Promise.all([
      import('echarts/core'),
      import('echarts/charts'),
      import('echarts/components'),
      import('echarts/features'),
      import('echarts/renderers'),
    ]).then(([core, charts, components, features, renderers]) => {
      core.use([
        charts.BarChart,
        charts.LineChart,
        charts.PieChart,
        components.TitleComponent,
        components.TooltipComponent,
        components.LegendComponent,
        components.GridComponent,
        features.LegacyGridContainLabel,
        renderers.CanvasRenderer,
      ]);
      return core;
    });
  }
  return echartsPromise;
}

export function echartPalette(dark: boolean) {
  return {
    text: dark ? '#e5e7eb' : '#334155',
    muted: dark ? '#9ca3af' : '#64748b',
    splitLine: dark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)',
    tooltipBg: dark ? '#1f2937' : '#ffffff',
    tooltipBorder: dark ? '#374151' : '#e2e8f0',
    primary: '#d49a1a',
    secondary: '#2563eb',
    success: '#16a34a',
    warning: '#f59e0b',
    info: '#0ea5e9',
    danger: '#dc2626',
    neutral: dark ? '#6b7280' : '#94a3b8',
  };
}

@Component({
  selector: 'app-echart',
  standalone: true,
  template: `<div #host class="w-full" [style.height]="height()"></div>`,
})
export class EchartComponent {
  readonly option = input<EChartsCoreOption | null>(null);
  readonly height = input<string>('280px');

  private readonly host = viewChild<ElementRef<HTMLDivElement>>('host');
  private readonly theme = inject(ThemeService);
  private readonly destroyRef = inject(DestroyRef);

  private chart: EChartsType | null = null;
  private observer: ResizeObserver | null = null;
  private destroyed = false;
  private renderSeq = 0;

  constructor() {
    effect(() => {
      const container = this.host()?.nativeElement;
      const opt = this.option();
      const isDark = this.theme.dark();
      if (!container || !opt) return;

      void this.renderChart(container, opt, isDark);
    });

    this.destroyRef.onDestroy(() => {
      this.destroyed = true;
      this.observer?.disconnect();
      this.observer = null;
      try {
        this.chart?.dispose();
      } catch {
        // Safe cleanup in non-DOM test environments
      }
      this.chart = null;
    });
  }

  private async renderChart(
    container: HTMLDivElement,
    opt: EChartsCoreOption,
    isDark: boolean
  ): Promise<void> {
    const seq = ++this.renderSeq;
    try {
      const echarts = await loadEcharts();
      if (this.destroyed || seq !== this.renderSeq) return;

      if (!this.chart) {
        this.chart = echarts.init(container, undefined, { renderer: 'canvas' });
        if (typeof ResizeObserver !== 'undefined') {
          this.observer = new ResizeObserver(() => {
            try {
              this.chart?.resize();
            } catch {
              // Ignore resize failures when detached
            }
          });
          this.observer.observe(container);
        }
      }

      const palette = echartPalette(isDark);
      const rawTooltip = opt['tooltip'];
      const normalizeTooltip = (tip: any) =>
        tip && typeof tip === 'object'
          ? {
              confine: true,
              ...tip,
              extraCssText: [
                'max-width: min(260px, 82vw); white-space: normal; word-break: break-word;',
                tip.extraCssText ?? '',
              ]
                .filter(Boolean)
                .join(' '),
            }
          : tip;

      const merged: EChartsCoreOption = {
        backgroundColor: 'transparent',
        textStyle: {
          color: palette.text,
          fontFamily: 'inherit',
        },
        ...opt,
        ...(rawTooltip !== undefined
          ? {
              tooltip: Array.isArray(rawTooltip)
                ? rawTooltip.map(normalizeTooltip)
                : normalizeTooltip(rawTooltip),
            }
          : {}),
      };
      this.chart.setOption(merged, { notMerge: true });
    } catch {
      // jsdom in Vitest lacks Canvas 2D context unless mocked; fail gracefully in tests.
    }
  }
}
