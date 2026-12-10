import { Injectable, inject } from '@angular/core';
import type { jsPDF } from 'jspdf';
import type { UserOptions } from 'jspdf-autotable';
import { ReportDownload } from './report-download.service';
import type { DashboardData } from './dashboard.service';
import type { FinancialYearItem, FinancialYearSummary } from './financial-year.service';
import type {
  SectorReportData,
  VotReportData,
} from '../components/budget-allocation/allocation-report-modal';
import type {
  ApplicationExpenditureSummary,
  ExpenditureApplicationsSummary,
  ExpenditureRecord,
} from './expenditure.service';

interface PdfKpi {
  label: string;
  value: string;
  sub?: string;
}

interface PdfContext {
  doc: jsPDF;
  autoTable: (doc: jsPDF, options: UserOptions) => void;
  pageWidth: number;
  pageHeight: number;
  margin: number;
  cursorY: number;
}

const NAVY: [number, number, number] = [0, 33, 94];
const GOLD: [number, number, number] = [255, 197, 90];
const SLATE: [number, number, number] = [71, 85, 105];
const BORDER: [number, number, number] = [203, 213, 225];

@Injectable({
  providedIn: 'root',
})
export class OfficialPdfService {
  private readonly downloader = inject(ReportDownload);
  private logoDataUrl: string | null | undefined;

  async downloadAllocationReport(report: any, preparedBy?: string | null): Promise<void> {
    const ctx = await this.createDocument({
      title: `VOT ALLOCATION & BUDGET REPORT (FY ${report.fiscal_year})`,
      subtitle: report.quarter
        ? `Quarter ${report.quarter} (${report.starts_on} to ${report.ends_on})`
        : `Full Year (${report.starts_on} to ${report.ends_on})`,
      reference: `FIN-RPT-${report.fiscal_year}${report.quarter ? '-Q' + report.quarter : ''}`,
      generatedAt: report.generated_at,
      preparedBy,
    });

    this.addKpis(ctx, [
      { label: 'Total VOT Budget', value: this.rm(report.totals?.budget) },
      { label: 'Assigned to Depts', value: this.rm(report.totals?.assigned) },
      { label: 'Reserved / Committed', value: this.rm(report.totals?.reserved) },
      { label: 'Actual Paid', value: this.rm(report.totals?.paid ?? 0) },
      { label: 'Available Balance', value: this.rm(report.totals?.available) },
    ]);

    this.addSectionHeading(ctx, '1. VOT Allocation Summary');
    const votBody = (report.vots ?? []).map((v: any) => [
      `${v.code} · ${v.name}\n${v.fund}`,
      this.rm(v.budget),
      this.rm(v.assigned),
      this.rm(v.reserved),
      this.rm(v.paid ?? 0),
      this.rm(v.available),
    ]);

    ctx.autoTable(ctx.doc, {
      startY: ctx.cursorY,
      margin: { left: ctx.margin, right: ctx.margin },
      head: [['VOT / Master Fund', 'Budget', 'Assigned', 'Committed', 'Actual Paid', 'Available']],
      body: votBody.length ? votBody : [['No VOT allocations found for the selected filters.', '', '', '', '', '']],
      theme: 'grid',
      styles: { fontSize: 8, cellPadding: 2.5, textColor: [30, 41, 59] },
      headStyles: { fillColor: NAVY, textColor: 255, fontStyle: 'bold' },
      alternateRowStyles: { fillColor: [248, 250, 252] },
      columnStyles: {
        1: { halign: 'right' },
        2: { halign: 'right' },
        3: { halign: 'right' },
        4: { halign: 'right' },
        5: { halign: 'right' },
      },
      foot: [
        [
          'TOTAL',
          this.rm(report.totals?.budget),
          this.rm(report.totals?.assigned),
          this.rm(report.totals?.reserved),
          this.rm(report.totals?.paid ?? 0),
          this.rm(report.totals?.available),
        ],
      ],
      footStyles: { fillColor: [241, 245, 249], textColor: NAVY, fontStyle: 'bold', halign: 'right' },
    });
    ctx.cursorY = (ctx.doc as any).lastAutoTable.finalY + 8;

    const deptRows: any[][] = [];
    for (const v of report.vots ?? []) {
      for (const d of v.departments ?? []) {
        deptRows.push([
          v.code,
          `${d.code} · ${d.name}`,
          this.rm(d.budget),
          this.rm(d.reserved),
          this.rm(d.paid ?? 0),
          this.rm(d.available),
          `${d.submitted}/${d.approved}/${d.rejected}`,
        ]);
      }
    }

    if (deptRows.length > 0) {
      this.addSectionHeading(ctx, '2. Department Allocation Breakdown');
      ctx.autoTable(ctx.doc, {
        startY: ctx.cursorY,
        margin: { left: ctx.margin, right: ctx.margin },
        head: [['VOT', 'Department', 'Allocated', 'Committed', 'Paid', 'Available', 'Sub/App/Rej']],
        body: deptRows,
        theme: 'grid',
        styles: { fontSize: 7.5, cellPadding: 2.2, textColor: [30, 41, 59] },
        headStyles: { fillColor: NAVY, textColor: 255, fontStyle: 'bold' },
        alternateRowStyles: { fillColor: [248, 250, 252] },
        columnStyles: {
          2: { halign: 'right' },
          3: { halign: 'right' },
          4: { halign: 'right' },
          5: { halign: 'right' },
          6: { halign: 'center' },
        },
      });
      ctx.cursorY = (ctx.doc as any).lastAutoTable.finalY + 8;
    }

    const transfers = report.transfers ?? [];
    if (transfers.length > 0) {
      this.addSectionHeading(ctx, '3. Budget Transfers in Period');
      ctx.autoTable(ctx.doc, {
        startY: ctx.cursorY,
        margin: { left: ctx.margin, right: ctx.margin },
        head: [['Date (MYT)', 'From', 'To', 'Reason', 'Actor', 'Amount']],
        body: transfers.map((t: any) => [
          this.formatDate(t.occurred_at),
          t.source_label,
          t.destination_label,
          t.reason || '—',
          t.actor_name || '—',
          this.rm(t.amount),
        ]),
        theme: 'grid',
        styles: { fontSize: 7.5, cellPadding: 2.2, textColor: [30, 41, 59] },
        headStyles: { fillColor: NAVY, textColor: 255, fontStyle: 'bold' },
        columnStyles: { 5: { halign: 'right' } },
      });
      ctx.cursorY = (ctx.doc as any).lastAutoTable.finalY + 8;
    }

    const periodTag = report.quarter ? `Q${report.quarter}` : 'Annual';
    await this.finalize(ctx, `eVOT-Official-Allocation-Report-${report.fiscal_year}-${periodTag}.pdf`);
  }

  async downloadVotDetailReport(data: VotReportData, preparedBy?: string | null): Promise<void> {
    const v = data.vot;
    const ctx = await this.createDocument({
      title: `VOT ALLOCATION DETAIL REPORT · ${v.vot_code}`,
      subtitle: `${v.name} — ${v.master_fund.code} (${v.master_fund.name})`,
      reference: `VOT-${v.vot_code}-FY${v.master_fund.fiscal_year}`,
      preparedBy,
    });

    this.addKpis(ctx, [
      { label: 'Total VOT Budget', value: this.rm(v.amount) },
      { label: 'Assigned to Depts', value: this.rm(v.allocated_to_sectors) },
      { label: 'Committed', value: this.rm(v.committed_amount) },
      { label: 'Actual Paid', value: this.rm(v.paid_amount) },
      { label: 'Unassigned Balance', value: this.rm(v.remaining_for_sectors), sub: `${v.utilization_percent}% utilized` },
    ]);

    this.addSectionHeading(ctx, '1. Department Allocations');
    ctx.autoTable(ctx.doc, {
      startY: ctx.cursorY,
      margin: { left: ctx.margin, right: ctx.margin },
      head: [['Code', 'Department', 'Allocated', 'Committed', 'Actual Paid', 'Remaining', 'Apps']],
      body: data.departments.length
        ? data.departments.map((d) => [
            d.shortform,
            d.name,
            this.rm(d.allocated),
            this.rm(d.committed),
            this.rm(d.paid),
            this.rm(d.remaining),
            String(d.applications_count),
          ])
        : [['—', 'No department allocations under this VOT.', '', '', '', '', '']],
      theme: 'grid',
      styles: { fontSize: 8, cellPadding: 2.3 },
      headStyles: { fillColor: NAVY, textColor: 255, fontStyle: 'bold' },
      columnStyles: {
        2: { halign: 'right' },
        3: { halign: 'right' },
        4: { halign: 'right' },
        5: { halign: 'right' },
        6: { halign: 'center' },
      },
    });
    ctx.cursorY = (ctx.doc as any).lastAutoTable.finalY + 8;

    if (data.applications.length > 0) {
      this.addSectionHeading(ctx, '2. Fund Applications');
      ctx.autoTable(ctx.doc, {
        startY: ctx.cursorY,
        margin: { left: ctx.margin, right: ctx.margin },
        head: [['Ref No.', 'Title', 'Dept', 'Status', 'Requested', 'Paid']],
        body: data.applications.map((a) => [
          a.application_number,
          a.title,
          a.department_shortform || '—',
          a.status.toUpperCase(),
          this.rm(a.requested_amount),
          this.rm(a.paid_amount),
        ]),
        theme: 'grid',
        styles: { fontSize: 7.5, cellPadding: 2.2 },
        headStyles: { fillColor: NAVY, textColor: 255, fontStyle: 'bold' },
        columnStyles: { 4: { halign: 'right' }, 5: { halign: 'right' } },
      });
      ctx.cursorY = (ctx.doc as any).lastAutoTable.finalY + 8;
    }

    if (data.expenditures.length > 0) {
      this.addSectionHeading(ctx, '3. Recorded Expenditures');
      ctx.autoTable(ctx.doc, {
        startY: ctx.cursorY,
        margin: { left: ctx.margin, right: ctx.margin },
        head: [['Date', 'Reference', 'Activity', 'Payee', 'Voucher', 'Status', 'Amount']],
        body: data.expenditures.map((e) => [
          e.paid_on || '—',
          e.reference,
          e.activity,
          e.payee,
          e.voucher_number,
          e.voided_at ? 'VOIDED' : 'RECORDED',
          this.rm(e.amount),
        ]),
        theme: 'grid',
        styles: { fontSize: 7.5, cellPadding: 2.2 },
        headStyles: { fillColor: NAVY, textColor: 255, fontStyle: 'bold' },
        columnStyles: { 6: { halign: 'right' } },
      });
      ctx.cursorY = (ctx.doc as any).lastAutoTable.finalY + 8;
    }

    await this.finalize(ctx, `eVOT-VOT-Report-${v.vot_code}-FY${v.master_fund.fiscal_year}.pdf`);
  }

  async downloadSectorDetailReport(data: SectorReportData, preparedBy?: string | null): Promise<void> {
    const a = data.allocation;
    const ctx = await this.createDocument({
      title: `DEPARTMENT ALLOCATION REPORT · ${a.sector.shortform}`,
      subtitle: `${a.sector.name} | ${a.vot.vot_code} · ${a.vot.name} (${a.master_fund.code})`,
      reference: `DEPT-${a.sector.shortform}-${a.vot.vot_code}-FY${a.master_fund.fiscal_year}`,
      preparedBy,
    });

    this.addKpis(ctx, [
      { label: 'Allocated Budget', value: this.rm(a.amount) },
      { label: 'Committed', value: this.rm(a.spent_amount) },
      { label: 'Actual Paid', value: this.rm(a.paid_amount) },
      { label: 'Unspent Commitment', value: this.rm(a.unspent_commitment) },
      { label: 'Available Balance', value: this.rm(a.remaining_amount), sub: `${a.utilization_percent}% utilized` },
    ]);

    this.addSectionHeading(ctx, '1. Fund Applications');
    ctx.autoTable(ctx.doc, {
      startY: ctx.cursorY,
      margin: { left: ctx.margin, right: ctx.margin },
      head: [['Ref No.', 'Title', 'Applicant', 'Status', 'Requested', 'Paid', 'Remaining']],
      body: data.applications.length
        ? data.applications.map((app) => [
            app.application_number,
            app.title,
            app.applicant_name || '—',
            app.status.toUpperCase(),
            this.rm(app.requested_amount),
            this.rm(app.paid_amount),
            this.rm(app.remaining_amount),
          ])
        : [['—', 'No fund applications recorded.', '', '', '', '', '']],
      theme: 'grid',
      styles: { fontSize: 7.5, cellPadding: 2.2 },
      headStyles: { fillColor: NAVY, textColor: 255, fontStyle: 'bold' },
      columnStyles: { 4: { halign: 'right' }, 5: { halign: 'right' }, 6: { halign: 'right' } },
    });
    ctx.cursorY = (ctx.doc as any).lastAutoTable.finalY + 8;

    if (data.expenditures.length > 0) {
      this.addSectionHeading(ctx, '2. Expenditure Vouchers');
      ctx.autoTable(ctx.doc, {
        startY: ctx.cursorY,
        margin: { left: ctx.margin, right: ctx.margin },
        head: [['Paid On', 'Reference', 'Activity', 'Payee', 'PV No.', 'Status', 'Amount']],
        body: data.expenditures.map((e) => [
          e.paid_on || '—',
          e.reference,
          e.activity,
          e.payee,
          e.voucher_number,
          e.voided_at ? 'VOIDED' : 'RECORDED',
          this.rm(e.amount),
        ]),
        theme: 'grid',
        styles: { fontSize: 7.5, cellPadding: 2.2 },
        headStyles: { fillColor: NAVY, textColor: 255, fontStyle: 'bold' },
        columnStyles: { 6: { halign: 'right' } },
      });
      ctx.cursorY = (ctx.doc as any).lastAutoTable.finalY + 8;
    }

    await this.finalize(
      ctx,
      `eVOT-Department-Report-${a.sector.shortform}-${a.vot.vot_code}-FY${a.master_fund.fiscal_year}.pdf`,
    );
  }

  async downloadExpenditureSummary(
    fiscalYear: number,
    summary: ExpenditureApplicationsSummary,
    applications: ApplicationExpenditureSummary[],
    preparedBy?: string | null,
  ): Promise<void> {
    const ctx = await this.createDocument({
      title: `EXPENDITURE LEDGER SUMMARY REPORT (FY ${fiscalYear})`,
      subtitle: 'Approved Fund Applications & Disbursement Tracking',
      reference: `EXP-SUM-${fiscalYear}`,
      preparedBy,
    });

    this.addKpis(ctx, [
      { label: 'Approved Total', value: this.rm(summary.approved_total), sub: `${summary.application_count} applications` },
      { label: 'Actual Paid Total', value: this.rm(summary.paid_total), sub: `${summary.fully_paid_count} fully paid` },
      { label: 'Remaining Balance', value: this.rm(summary.remaining_total), sub: `${summary.unpaid_count} unpaid` },
    ]);

    this.addSectionHeading(ctx, 'Approved Applications & Expenditure Utilization');
    const body = applications.map((a) => [
      `${a.application_number}\n${a.title}`,
      `${a.sector_allocation?.sector?.shortform || a.sector_allocation?.sector?.name || '—'} · ${a.sector_allocation?.vot_allocation?.vot_code || '—'}`,
      a.payment_status.toUpperCase(),
      this.rm(a.requested_amount),
      this.rm(a.paid_amount),
      this.rm(a.remaining_amount),
    ]);

    ctx.autoTable(ctx.doc, {
      startY: ctx.cursorY,
      margin: { left: ctx.margin, right: ctx.margin },
      head: [['Application', 'Dept / VOT', 'Payment Status', 'Approved', 'Paid', 'Remaining']],
      body: body.length ? body : [['No approved applications match current filters.', '', '', '', '', '']],
      theme: 'grid',
      styles: { fontSize: 7.8, cellPadding: 2.3 },
      headStyles: { fillColor: NAVY, textColor: 255, fontStyle: 'bold' },
      columnStyles: {
        3: { halign: 'right' },
        4: { halign: 'right' },
        5: { halign: 'right' },
      },
    });
    ctx.cursorY = (ctx.doc as any).lastAutoTable.finalY + 8;

    await this.finalize(ctx, `eVOT-Expenditure-Summary-${fiscalYear}.pdf`);
  }

  async downloadExpenditureDetail(
    detail: {
      entry: ExpenditureRecord;
      application_summary: any;
      sibling_entries: Array<{
        id: number;
        reference: string;
        paid_on: string;
        activity: string;
        payee: string;
        voucher_number: string;
        amount: string;
        voided_at: string | null;
      }>;
    },
    preparedBy?: string | null,
  ): Promise<void> {
    const entry = detail.entry;
    const totalAmount = entry.lines.reduce((s, l) => s + Number(l.amount || 0), 0);
    const appSum = detail.application_summary;

    const ctx = await this.createDocument({
      title: `OFFICIAL EXPENDITURE VOUCHER STATEMENT`,
      subtitle: `${entry.activity} (${entry.voided_at ? 'VOIDED' : 'RECORDED'})`,
      reference: entry.reference,
      preparedBy,
    });

    this.addKpis(ctx, [
      { label: 'Disbursed Amount', value: this.rm(totalAmount) },
      { label: 'Payment Voucher (PV)', value: entry.voucher_number || '—' },
      { label: 'Local Order (LO)', value: entry.lo_number || '—' },
      { label: 'Warrant Number', value: entry.warrant_number || '—' },
    ]);

    this.addSectionHeading(ctx, '1. Disbursement Particulars');
    const detailRows: string[][] = [
      ['Reference Number', entry.reference],
      ['Payment Date', entry.paid_on],
      ['Activity / Purpose', entry.activity],
      ['Payee / Supplier', entry.payee],
      ['Status', entry.voided_at ? `VOIDED (${entry.void_reason || 'No reason'})` : 'RECORDED / VALID'],
      ['Recorded By', entry.creator?.name || '—'],
      ['Notes', entry.notes || '—'],
    ];

    if (appSum) {
      detailRows.push(
        ['Budget Lineage', `${appSum.master_fund_code} · ${appSum.vot_code} (${appSum.vot_name}) · ${appSum.department_shortform} (FY ${appSum.fiscal_year})`],
        ['Linked Application', `${appSum.application_number} — ${appSum.title}`],
        ['Application Balance Summary', `Approved: ${this.rm(appSum.approved_amount)} | Total Paid: ${this.rm(appSum.paid_total)} | Remaining: ${this.rm(appSum.remaining_amount)}`],
      );
    }

    ctx.autoTable(ctx.doc, {
      startY: ctx.cursorY,
      margin: { left: ctx.margin, right: ctx.margin },
      body: detailRows,
      theme: 'grid',
      styles: { fontSize: 8.5, cellPadding: 2.5 },
      columnStyles: {
        0: { cellWidth: 48, fontStyle: 'bold', fillColor: [241, 245, 249], textColor: NAVY },
      },
    });
    ctx.cursorY = (ctx.doc as any).lastAutoTable.finalY + 8;

    if (detail.sibling_entries.length > 0) {
      this.addSectionHeading(ctx, '2. Related Disbursements on Linked Application');
      ctx.autoTable(ctx.doc, {
        startY: ctx.cursorY,
        margin: { left: ctx.margin, right: ctx.margin },
        head: [['Date', 'Reference', 'Activity', 'Payee', 'PV No.', 'Status', 'Amount']],
        body: detail.sibling_entries.map((s) => [
          s.paid_on,
          s.reference,
          s.activity,
          s.payee,
          s.voucher_number,
          s.voided_at ? 'VOIDED' : 'RECORDED',
          this.rm(s.amount),
        ]),
        theme: 'grid',
        styles: { fontSize: 7.8, cellPadding: 2.2 },
        headStyles: { fillColor: NAVY, textColor: 255, fontStyle: 'bold' },
        columnStyles: { 6: { halign: 'right' } },
      });
      ctx.cursorY = (ctx.doc as any).lastAutoTable.finalY + 8;
    }

    await this.finalize(ctx, `eVOT-Expenditure-${entry.reference}.pdf`);
  }

  async downloadDashboardSummary(
    overview: DashboardData,
    preparedBy?: string | null,
  ): Promise<void> {
    const ctx = await this.createDocument({
      title: `EXECUTIVE BUDGET DASHBOARD REPORT (FY ${overview.fiscal_year})`,
      subtitle: `Status: ${(overview.financial_year_status ?? 'active').toUpperCase()} · ${overview.summary.fund_count} Master Funds`,
      reference: `DASH-${overview.fiscal_year}`,
      generatedAt: overview.generated_at,
      preparedBy,
    });

    this.addKpis(ctx, [
      { label: 'Total Budget', value: this.rm(overview.summary.total_budget) },
      { label: 'Allocated to VOT', value: this.rm(overview.summary.allocated) },
      { label: 'Approved Commitments', value: this.rm(overview.summary.committed) },
      { label: 'Actual Paid', value: this.rm(overview.summary.paid ?? 0) },
      { label: 'Not Yet Allocated', value: this.rm(overview.summary.unallocated) },
    ]);

    if (overview.funds.length > 0) {
      this.addSectionHeading(ctx, '1. Master Funds Overview');
      ctx.autoTable(ctx.doc, {
        startY: ctx.cursorY,
        margin: { left: ctx.margin, right: ctx.margin },
        head: [['Code', 'Master Fund', 'Total Budget', 'Allocated', 'Remaining']],
        body: overview.funds.map((f) => [
          f.code,
          f.name,
          this.rm(f.total_amount),
          this.rm(f.allocated_amount),
          this.rm(f.remaining_balance),
        ]),
        theme: 'grid',
        styles: { fontSize: 8, cellPadding: 2.3 },
        headStyles: { fillColor: NAVY, textColor: 255, fontStyle: 'bold' },
        columnStyles: { 2: { halign: 'right' }, 3: { halign: 'right' }, 4: { halign: 'right' } },
      });
      ctx.cursorY = (ctx.doc as any).lastAutoTable.finalY + 8;
    }

    const vots = overview.vot_breakdown ?? [];
    if (vots.length > 0) {
      this.addSectionHeading(ctx, '2. VOT Utilization Breakdown');
      ctx.autoTable(ctx.doc, {
        startY: ctx.cursorY,
        margin: { left: ctx.margin, right: ctx.margin },
        head: [['VOT Code', 'Category', 'Budget', 'Assigned', 'Committed', 'Actual Paid']],
        body: vots.map((v) => [
          v.vot_code,
          v.name,
          this.rm(v.allocated),
          this.rm(v.assigned),
          this.rm(v.committed),
          this.rm(v.paid),
        ]),
        theme: 'grid',
        styles: { fontSize: 8, cellPadding: 2.3 },
        headStyles: { fillColor: NAVY, textColor: 255, fontStyle: 'bold' },
        columnStyles: {
          2: { halign: 'right' },
          3: { halign: 'right' },
          4: { halign: 'right' },
          5: { halign: 'right' },
        },
      });
      ctx.cursorY = (ctx.doc as any).lastAutoTable.finalY + 8;
    }

    const depts = overview.top_departments ?? [];
    if (depts.length > 0) {
      this.addSectionHeading(ctx, '3. Top Departments Utilization');
      ctx.autoTable(ctx.doc, {
        startY: ctx.cursorY,
        margin: { left: ctx.margin, right: ctx.margin },
        head: [['Code', 'Department', 'Allocated', 'Committed', 'Actual Paid']],
        body: depts.map((d) => [
          d.shortform,
          d.name,
          this.rm(d.allocated),
          this.rm(d.committed),
          this.rm(d.paid),
        ]),
        theme: 'grid',
        styles: { fontSize: 8, cellPadding: 2.3 },
        headStyles: { fillColor: NAVY, textColor: 255, fontStyle: 'bold' },
        columnStyles: { 2: { halign: 'right' }, 3: { halign: 'right' }, 4: { halign: 'right' } },
      });
      ctx.cursorY = (ctx.doc as any).lastAutoTable.finalY + 8;
    }

    await this.finalize(ctx, `eVOT-Executive-Dashboard-${overview.fiscal_year}.pdf`);
  }

  async downloadFinancialYearsSummary(
    years: FinancialYearItem[],
    summary: FinancialYearSummary,
    preparedBy?: string | null,
  ): Promise<void> {
    const ctx = await this.createDocument({
      title: 'MULTI-YEAR FINANCIAL CYCLE SUMMARY REPORT',
      subtitle: `Current Default Year: ${summary.current_year ?? '—'} · Total Cycles: ${summary.total_years}`,
      reference: `FY-CYCLES-${summary.current_year ?? new Date().getFullYear()}`,
      preparedBy,
    });

    this.addKpis(ctx, [
      { label: 'Total Years', value: String(summary.total_years) },
      { label: 'Active', value: String(summary.active_years) },
      { label: 'Locked', value: String(summary.locked_years) },
      { label: 'Closed', value: String(summary.closed_years) },
      { label: 'Current Year', value: String(summary.current_year ?? '—') },
    ]);

    this.addSectionHeading(ctx, 'Financial Cycles & Budget Execution');
    ctx.autoTable(ctx.doc, {
      startY: ctx.cursorY,
      margin: { left: ctx.margin, right: ctx.margin },
      head: [['Year', 'Title & Period', 'Status', 'Master Budget', 'VOT Allocated', 'Committed', 'Actual Paid']],
      body: years.map((y) => [
        `${y.year}${y.is_current ? ' (Current)' : ''}`,
        `${y.name}\n${y.starts_on} – ${y.ends_on}`,
        y.status.toUpperCase(),
        this.rm(y.master_fund_budget),
        this.rm(y.vot_allocated),
        this.rm(y.committed_amount),
        this.rm(y.paid_amount),
      ]),
      theme: 'grid',
      styles: { fontSize: 7.8, cellPadding: 2.3 },
      headStyles: { fillColor: NAVY, textColor: 255, fontStyle: 'bold' },
      columnStyles: {
        3: { halign: 'right' },
        4: { halign: 'right' },
        5: { halign: 'right' },
        6: { halign: 'right' },
      },
    });
    ctx.cursorY = (ctx.doc as any).lastAutoTable.finalY + 8;

    await this.finalize(ctx, 'eVOT-Financial-Years-Summary.pdf');
  }

  private async createDocument(meta: {
    title: string;
    subtitle: string;
    reference: string;
    generatedAt?: string | null;
    preparedBy?: string | null;
  }): Promise<PdfContext> {
    const [{ jsPDF }, autoTableMod, logoUrl] = await Promise.all([
      import('jspdf'),
      import('jspdf-autotable'),
      this.getLogoDataUrl(),
    ]);

    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 14;

    // Navy institutional banner
    doc.setFillColor(...NAVY);
    doc.rect(0, 0, pageWidth, 24, 'F');
    doc.setFillColor(...GOLD);
    doc.rect(0, 24, pageWidth, 1.6, 'F');

    let textStartX = margin;
    if (logoUrl) {
      doc.setFillColor(255, 255, 255);
      doc.roundedRect(margin, 3.5, 17, 17, 2.5, 2.5, 'F');
      doc.addImage(logoUrl, 'PNG', margin + 1.2, 4.7, 14.6, 14.6);
      textStartX = margin + 21;
    }

    doc.setTextColor(...GOLD);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.text('POLITEKNIK MERSING JOHOR · OFFICIAL FINANCIAL DOCUMENT', textStartX, 9.5);

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(13.5);
    doc.text('eVOT Management Budget System', textStartX, 16.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.text(`Ref: ${meta.reference}`, pageWidth - margin, 10, { align: 'right' });
    doc.text(`Generated: ${this.formatDate(meta.generatedAt)}`, pageWidth - margin, 15.5, {
      align: 'right',
    });
    if (meta.preparedBy) {
      doc.text(`Prepared by: ${meta.preparedBy}`, pageWidth - margin, 20.5, { align: 'right' });
    }

    let cursorY = 33;
    doc.setTextColor(...NAVY);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text(meta.title, margin, cursorY);
    cursorY += 5;

    doc.setTextColor(...SLATE);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    const subtitleLines = doc.splitTextToSize(meta.subtitle, pageWidth - margin * 2);
    doc.text(subtitleLines, margin, cursorY);
    cursorY += subtitleLines.length * 4.2 + 3;

    return {
      doc,
      autoTable: autoTableMod.default,
      pageWidth,
      pageHeight,
      margin,
      cursorY,
    };
  }

  private addKpis(ctx: PdfContext, kpis: PdfKpi[]): void {
    const gap = 3;
    const usable = ctx.pageWidth - ctx.margin * 2;
    const width = (usable - gap * (kpis.length - 1)) / kpis.length;
    const height = 16.5;

    this.ensureSpace(ctx, height + 6);

    kpis.forEach((kpi, index) => {
      const x = ctx.margin + index * (width + gap);
      ctx.doc.setFillColor(248, 250, 252);
      ctx.doc.setDrawColor(...BORDER);
      ctx.doc.roundedRect(x, ctx.cursorY, width, height, 1.5, 1.5, 'FD');

      ctx.doc.setFillColor(...NAVY);
      ctx.doc.rect(x, ctx.cursorY, width, 1.2, 'F');

      ctx.doc.setTextColor(...SLATE);
      ctx.doc.setFont('helvetica', 'normal');
      ctx.doc.setFontSize(7);
      ctx.doc.text(kpi.label, x + 2.5, ctx.cursorY + 5.5, { maxWidth: width - 5 });

      ctx.doc.setTextColor(...NAVY);
      ctx.doc.setFont('helvetica', 'bold');
      ctx.doc.setFontSize(9.5);
      ctx.doc.text(kpi.value, x + 2.5, ctx.cursorY + 11.2, { maxWidth: width - 5 });

      if (kpi.sub) {
        ctx.doc.setTextColor(...SLATE);
        ctx.doc.setFont('helvetica', 'normal');
        ctx.doc.setFontSize(6.5);
        ctx.doc.text(kpi.sub, x + 2.5, ctx.cursorY + 14.8, { maxWidth: width - 5 });
      }
    });

    ctx.cursorY += height + 7;
  }

  private addSectionHeading(ctx: PdfContext, text: string): void {
    this.ensureSpace(ctx, 14);
    ctx.doc.setTextColor(...NAVY);
    ctx.doc.setFont('helvetica', 'bold');
    ctx.doc.setFontSize(10);
    ctx.doc.text(text, ctx.margin, ctx.cursorY);
    ctx.doc.setDrawColor(...GOLD);
    ctx.doc.setLineWidth(0.5);
    ctx.doc.line(ctx.margin, ctx.cursorY + 1.5, ctx.margin + 42, ctx.cursorY + 1.5);
    ctx.cursorY += 5;
  }

  private ensureSpace(ctx: PdfContext, neededHeight: number): void {
    if (ctx.cursorY + neededHeight > ctx.pageHeight - 22) {
      ctx.doc.addPage();
      ctx.cursorY = 18;
    }
  }

  private async finalize(ctx: PdfContext, filename: string): Promise<void> {
    this.ensureSpace(ctx, 28);
    const sigY = ctx.cursorY + 4;
    const colWidth = (ctx.pageWidth - ctx.margin * 2 - 12) / 3;
    const labels = [
      'Prepared by / Disediakan oleh:',
      'Checked by / Disemak oleh:',
      'Approved by / Diluluskan oleh:',
    ];

    labels.forEach((label, idx) => {
      const x = ctx.margin + idx * (colWidth + 6);
      ctx.doc.setTextColor(...SLATE);
      ctx.doc.setFont('helvetica', 'normal');
      ctx.doc.setFontSize(7.5);
      ctx.doc.text(label, x, sigY);
      ctx.doc.setDrawColor(...BORDER);
      ctx.doc.setLineWidth(0.35);
      ctx.doc.line(x, sigY + 13, x + colWidth, sigY + 13);
      ctx.doc.text('Name, Stamp & Date / Nama, Cop & Tarikh', x, sigY + 17);
    });

    const totalPages = ctx.doc.getNumberOfPages();
    for (let page = 1; page <= totalPages; page++) {
      ctx.doc.setPage(page);
      ctx.doc.setDrawColor(...BORDER);
      ctx.doc.setLineWidth(0.25);
      ctx.doc.line(ctx.margin, ctx.pageHeight - 12, ctx.pageWidth - ctx.margin, ctx.pageHeight - 12);
      ctx.doc.setTextColor(...SLATE);
      ctx.doc.setFont('helvetica', 'normal');
      ctx.doc.setFontSize(7.5);
      ctx.doc.text(
        'eVOT Official Financial Statement · Politeknik Mersing Johor (Malaysia Time UTC+8)',
        ctx.margin,
        ctx.pageHeight - 7.5,
      );
      ctx.doc.text(`Page ${page} of ${totalPages}`, ctx.pageWidth - ctx.margin, ctx.pageHeight - 7.5, {
        align: 'right',
      });
    }

    const blob = ctx.doc.output('blob');
    await this.downloader.save(blob, filename);
  }

  private rm(value: string | number | null | undefined): string {
    const num = Number(value ?? 0);
    return `RM ${num.toLocaleString('en-MY', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }

  private formatDate(value?: string | null): string {
    const date = value ? new Date(value) : new Date();
    if (Number.isNaN(date.getTime())) return String(value ?? '');
    return date.toLocaleString('en-MY', {
      timeZone: 'Asia/Kuala_Lumpur',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  private async getLogoDataUrl(): Promise<string | null> {
    if (this.logoDataUrl !== undefined) {
      return this.logoDataUrl;
    }
    try {
      const response = await fetch('/images/logo-evot-mobile.png');
      if (!response.ok) {
        this.logoDataUrl = null;
        return null;
      }
      const blob = await response.blob();
      this.logoDataUrl = await new Promise<string | null>((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(typeof reader.result === 'string' ? reader.result : null);
        reader.onerror = () => resolve(null);
        reader.readAsDataURL(blob);
      });
      return this.logoDataUrl;
    } catch {
      this.logoDataUrl = null;
      return null;
    }
  }
}
