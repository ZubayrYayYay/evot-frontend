# Requirements and evidence tracker

R = reported requirement in the supplied implementation plan; E = engineering interpretation; Q = unresolved policy. Original FYP report references are not independently verified. Existing prototype pages do not by themselves establish acceptance.

| R | Use case | Planned screen / API area | Verification | Status at this checkpoint |
|---|---|---|---|---|
| FR-01 login by email or username | UC-3 | Login; auth | T01 | Email sessions implemented; username pending |
| FR-02 role-authorized access | UC-3 | All pages/endpoints | T02 | Active-status and legacy finance restriction tested; full three-role scope pending |
| FR-03 annual budgets/VOT | UC-4 | Budgets; categories/allocations | T04 | Prototype exists; schema reconciliation pending |
| FR-04 department limits | UC-4 | Allocation editor | T05 | Decimal-safe adjustment service pending |
| FR-05 balances | UC-4 | Balances/dashboard/export | T05-T08 | Cross-surface reconciliation pending |
| FR-06 HoD submission | UC-2 | New application | T06 | Scoped replacement pending; legacy endpoint finance-restricted |
| FR-07 sufficient funds | UC-2 | Submission/decision | T06 | Exact-decimal/locked tests pending |
| FR-08 application status | UC-2 | History/review | T07-T09 | Atomic lifecycle/idempotency pending |
| FR-09 dashboard | UC-7 | Institutional overview | T11 | Finance overview and fiscal-year totals tested; full role scope/export reconciliation pending |
| FR-10 expenditure charts | UC-7 | Utilization chart/table | T11 | Committed-utilization definition Q03; verification pending |
| FR-11 audit reports | UC-7 | Report preview, PDF/XLSX | T12 | Pending; Q09 templates needed |
| FR-12 own name/email | UC-6 | Profile | T03 | Existing editor retained; email conflict Q02 unresolved |
| FR-13 permissions/history | UC-6 | Profile/history | T03 | Session identity available; scoped history pending |
| FR-14 registration | UC-5 | Register | T01/T03 | Pending/no-role registration; lifecycle verification to extend |
| FR-15 registration decisions | UC-5 | Account approval queue | T03 | Explicit approval/rejection workflow pending |
| FR-16 admin-created accounts | UC-5 | Accounts | T03 | Initial web/CLI provisioning added; account safeguards pending |
| FR-17 safe credential reset | UC-5 | Reset invitation | T03 | Pending |
| FR-18 audit business changes | UC-1 | Read-only audit viewer | T10 | Transactional audit infrastructure pending |
| FR-19 server actor/time | UC-1 | Audit records | T10 | Pending |

## Non-functional work

| IDs | Plan requirement | Evidence still needed |
|---|---|---|
| NFR-01..03 | RBAC, HTTPS, password hashing | Full object-scope matrix and deployed TLS; Laravel password hashing retained |
| NFR-04..06 | Availability, InnoDB transactions, midnight backup | Institutional SLA, real MySQL rollback/concurrency, backup restore |
| NFR-07..09 | <3s, 50 concurrent users, Angular signals | Load dataset/percentile agreement and benchmark; identity now signal-based |
| NFR-10..12 | Shared Capacitor, responsive UI, spreadsheet audits | Source consolidation, device UAT, verified XLSX |

UR source table is unavailable. Preserve UR-13 as unresolved management sign-off (Q01), UR-12 as unverified urgent native push (Q08); obtain the original report before claiming complete UR-01..14 traceability.

## Test register

- T01/T02: authentication and restricted legacy API checks in `evot-backend/tests/Feature/AuthenticationTest.php`; frontend auth service/guard regression tests. These are a subset of plan acceptance.
- T03-T15: account safeguards, budgets, submission/approval/rejection, concurrency, rollback, audit, dashboard/export reconciliation, uploads, Android and performance remain open.
- Browser CSRF denial is tested with Laravel's testing bypass disabled. Full browser cookie/proxy end-to-end testing remains open.
- SQLite checks cover authentication, filtered budget summaries and dashboard totals on controlled fixtures. They do not establish MySQL locking, concurrent-write correctness or institutional financial reconciliation.
- U01-U06 stakeholder evaluation/signatures remain pending.
