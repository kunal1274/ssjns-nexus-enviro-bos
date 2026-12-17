# Domain and workflows
## Entities
Tenant, Company, Site, User, Role, Permission, RoleAssignment; Permit, PermitScope, Obligation, RuleVersion, Evidence, Review, ComplianceEvaluation, Alert, Incident, CAPA, Inspection, ReportRun, SubmissionReceipt; Project, WBS, Task, BudgetVersion, BudgetLine, CostTransaction, PO/Line; HCF, Contract, Rate; WasteCategory, WastePackage, Collection/Line, Trip/Stop, Vehicle, Receipt/Line, Batch/Input, Disposal/Line; Equipment, Calibration, Sample, RawMeasurement, Device; BillableEvent, DraftInvoice/Line; AuditEvent, OutboxMessage, ToolExecution.
All business tables tenant-scoped, site-scoped when relevant; compound FKs guard cross-tenant links. UUID PKs; Decimal money/weight; UTC timestamps with source zone; effective-date rules; unique scoped external identifiers and idempotency keys. Evidence has storage key, hash, author, capture time and version. No destructive overwrite of approved evidence.
## State transitions
Permit: draft -> evidence pending -> reviewed -> active (only verified scope) -> expired/suspended/superseded. Review is internal, not regulator approval.
Waste: collected -> in transit -> received -> evidence pending -> treated recorded -> downstream dispatch recorded; exceptions are parallel case records. Record actual events even if unexpected, never falsify. No normal release until approved criteria met; authorised exception workflow with reason/evidence; no bypass of legal obligations.
Report: draft -> reconciled -> reviewer approved -> exported -> submitted (verified external evidence) -> acknowledged. Export is not submission.
Incident: open -> triaged -> notification recorded -> investigation -> CAPA -> verified closure. Major incidents create immediate notification task and 24h reporting timer.
Budget: draft -> approved internal baseline -> superseded; posted cost and open commitment must not overlap. 
## Core invariants
No duplicate package, no negative amounts without authorised reversal, no duplicate billing event, no category-treatment mismatch in normal release, no unverified disposal recipient confirmation. Mass balance per stream/site/period with discrepancy preserved. Missing generation timestamp explicitly unknown. Retention and legal hold enforced for applicable records.
