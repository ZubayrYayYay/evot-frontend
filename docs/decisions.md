# Decision register

All entries are open as of 8 October 2026. Proposed defaults are engineering recommendations from the supplied plan, not institutional approval. Decision owner/date/sign-off have not been provided.

| ID | Decision needed | Proposed prototype behavior / existing gap |
|---|---|---|
| Q01 | Approval authority, large-request thresholds, system administration | Finance approves; management monitors. No threshold or second approval stage. Current `Super Admin` temporarily represents finance administration. UR-13 remains open. |
| Q02 | Can users change institutional email? | Plan proposes read-only email. Existing profile editor still allows it; reconcile at M2 rather than claiming FR-12 accepted. |
| Q03 | Commitments vs actual spending; reservations/reversals | Pending reserves nothing; approval commits once. No actual-payment claim, partial approvals or reversal. Legacy money services still need replacement. |
| Q04 | Pending/rejected accounts and institution email policy | Registration now has null role. Existing active/inactive/pending enum needs rejected/suspended migration and explicit decision endpoints. |
| Q05 | Global VOT catalog, fiscal boundaries, rollover and ceiling | Proposed unique department/VOT/year allocations. Existing MasterFund -> VotAllocation -> SectorAllocation structure requires owner reconciliation and a migration design. |
| Q06 | PDF size/count, scanning and retention | Proposed one private PDF <=10 MiB. Existing public attachment implementation does not meet this. |
| Q07 | Parent master pool and notification persistence | Do not introduce a new master cap. Existing prototype already has one; preserve data pending reconciliation. Add documented notification/outbox tables later. |
| Q08 | Push provider, urgency, recipients, refresh SLA | Persistent inbox and queued Android push; no provider/device configured or tested. |
| Q09 | Polyrate/ILKA templates, latency metric, SLA, recovery objectives | No compliance claim until templates and measurements are approved. |
| Q10 | Deletion, record retention and fiscal closure | Proposed archive for referenced business records; current cascade/delete behavior needs migration and safeguards. |
| Q11 | Language, currency, time zone, profile fields | Proposed Malay-first UI, MYR, Asia/Kuala_Lumpur display and midnight backup, UTC storage. Existing UI mixes languages. |

## Next review

First resolve Q01-Q03 and the existing schema discrepancy in Q05/Q07. Confirm whether to migrate the prototype to the plan or revise the plan around the prototype. Preserve existing records and require a reconciliation dry run before any data conversion.
