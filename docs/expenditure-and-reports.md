# Expenditure and financial reports

## Record a payment

Open **Expenditure register** from the desktop sidebar, or **Others** on the phone. Choose the financial year and select **Record payment**. Supply the payment date, activity, payee and payment voucher reference. Warrant number, LO number and notes are optional.

Choose a department/VOT budget and an approved application, then enter the amount actually paid. Partial payments are supported. **Add another budget line** splits one payment across multiple VOTs, departments or applications. The server rejects payments exceeding the unpaid approved amount or the available budget. Dates must belong to the selected budgets' financial year and cannot be in the future according to the backend's date.

A payment without an application needs **Direct expenditure** permission. It consumes available budget immediately. A payment against an approved application consumes the existing reservation, so it does not deduct the budget twice. Failed requests keep form entries; retries use the same request reference to prevent duplicate payments. To correct a saved payment, void it with a reason and create a replacement. Voiding preserves its original details and restores the appropriate available budget or unpaid application amount.

The register supports search, year and status filters, pagination, and visible payment details. References include voucher, warrant, LO and the generated expenditure number. Records are shared across the institution for authorized finance users; they are not department-private.

## View and download

Open **Financial reports**, select the year, and optionally filter by department, master fund or VOT. The report includes department/VOT totals and monthly paid expenditure. Excel and CSV exports use the same filters. Browser print supports saving a PDF through the print dialog. Android exports open the system share sheet so you can choose a file destination or another app.

Figures mean:

- **Allocated**: budgets assigned to departments.
- **Paid**: recorded expenditure, excluding voided entries.
- **Unpaid commitments**: approved application amounts less payments against those applications.
- **Available**: allocated less paid and unpaid commitments, assuming the legacy budget counter reconciles. A reconciliation warning flags differences; it does not silently repair old data.
- **Balance before commitments**: allocated less paid; this is the historical spreadsheet's balance convention.

Reports show the current recorded position for a financial year. They are not frozen month-end statements. Voiding an entry removes it from that payment month's reported expenditure; the register retains the audit details.

## Excel template mapping

The download recreates the structure and formatting extracted from `Copy of eVOT 2022.xlsx`: MASTER, REPORT, PERCENTAGE OF EXPENDITURE and one activity sheet per department that has matching allocations. It preserves VOT headings, template fonts/colors, column widths, merged headings, warrant/LO/notes columns and department balance sections. It expands beyond the template's 31 department rows and 41 activity rows when needed; additional VOT codes get their own columns. V-prefixed numeric codes are mapped to the equivalent template code.

The workbook uses live system data and the selected year. It is not a byte-for-byte copy of the 2022 file. Broken Google Sheets sparkline functions, division-by-zero results and inconsistent total ranges are replaced with valid values/formulas. Zero-budget percentages show N/A. The percentage sheet is now populated. Payment date, payee, voucher and expenditure reference appear in the notes column. The department footer's balance excluding KOPERASI uses consistently matched budget and payment categories; ordinary reports include all selected VOTs.

This is an export snapshot: departmental sum/balance formulas have calculated cached values, while cross-sheet reports are populated from the database. Editing downloaded activity rows does not rebuild every summary sheet. Download a fresh report for the current system position.

Only template formatting/layout was retained in backend `resources/reports/`; historical 2022 financial records were not imported. User-supplied cell text is stored as text and CSV values are escaped to prevent spreadsheet formula execution.

## Permissions and deployment

Super Admin receives all new permissions automatically. Assign other roles explicitly in Role management: View expenditure, Record expenditure, Direct expenditure, Void expenditure, View financial reports and Export financial reports. Action permissions depend on their corresponding view permission. These capabilities grant institution-wide financial access.

Run `php artisan migrate` in each backend environment. Migration `2026_10_09_130000_create_expenditures` was applied to the configured local development MySQL database. It adds tables/permissions and preserves existing accounts, allocations and applications. PHP BCMath, DOM and ZIP are required by Composer. Exports are generated privately and temporary XLSX responses are removed after delivery. No external spreadsheet service or license is needed.

Automated tests cover partial payments, overpayments, duplicate requests, direct expenditure, multi-line rollback, voids, permission checks, report filters, zero budgets, safe cell contents and template expansion. Visual review used synthetic data. MySQL concurrency/load testing and report sharing on a physical Android phone remain to be verified.
