# G04 commercial and reporting candidate

Base b647d85 (G03-admin verified). Additive migration 202612190001_commercial_reporting. No main merge. User accepted G03 demo limitations and requested architecture continuity. See G04_ARCHITECTURE_CONTINUITY.md.

## Scope and decisions
- PER_KG bills reconciled recorded receipt kg on receipt UTC month. The contract must cover service collection time; discrepant amounts require accepted independent variance evidence. A pending receipt, unknown rate, and missed collection are held, not invented.
- PER_COLLECTION bills a completed collection once, on latest recorded package receipt date, only when all packages are reconciled. Later additions do not create another visit charge.
- FIXED_MONTHLY bills a closed, fully covered UTC month once, no proration; require reconciled service evidence and no missed/incomplete scheduled service for that month. Fractional/partial periods, tax, currency conversion, credits/reversals, invoice numbering compliance, contract amendments and actual accounting are not implemented. Prices are fictional INR.
- BillableEvent is an immutable invoice source line; scoped unique sourceKey prevents double billing, server recomputes exact rate/quantity and total under site lock; accepted source identifiers preserved. Maker can create draft, separate reviewer can review, maker can record bounded synthetic payment; only independently reviewed drafts enter demo outstanding. No actual fund movement, tax invoice, GL, external ERP or statutory receivable.
- Review/receipt/working paper records append-only and audited; idempotency conflict and rollback protect source data. Report generation reads persisted source events from a consistent transaction for UTC year with opening/closing mass balance, categories, source IDs and incident record references. Missing evidence/records, unclosed year, variance, impossible mass balance block synthetic dataset review. Prior-year coverage evidence must carry G04-COVERAGE:<year>:OPERATIONAL_DATASET_ONLY and be accepted and digest verified. Marker applies only to synthetic coverage, not real completeness. Before review recalculate snapshot/hash; changed sources require a new version.
- Official Form IV field mapping and actual monitoring results not yet validated; export is JSON working paper (not regulatory form); neither export nor dataset review marks submitting or certifies regulatory status. Calendar uses G00 planned dates, scoped permit/condition evidence, open safety cases; unknown never verified. N/A may only be displayed for justified configured applicability; no N/A entry action in MVP because actual applicability is not confirmed. C16 partial (operational dataset/review proof, official form not validated), C26 internal demo semantics only.
- Three prior-year June historical contracts seeded once per tenant with complete 8 kg per contract. One contract per method. Current G03 sample records remain. Two new guided journeys extend the prior three.
- Recovery registry extended to include all G04 models. Old JSON snapshots need corresponding old release/database manifest; restore on version-matched release then forward migrate. Native archive first before upgrade. Rollback does not drop tables or overwrite source; restore trusted pre-upgrade native dump to fresh isolated DB and review before separate cutover.

## API surface (scoped REST v1)
GET /sites/:siteId/commercial/contracts, /preview?contractId=&month=YYYY-MM, /receivables?customerId=, /invoices/:invoiceId, /calendar, /annual-preview?year=&coverageEvidenceId=, /reports.
POST /sites/:siteId/commercial/invoices/draft {contractId,month,sourceKeys[]}; /invoices/:invoiceId/review {note}; /invoices/:invoiceId/demo-payments {reference,amount}; /reports/draft {year,coverageEvidenceId?}; /reports/:reportId/review {note}. Idempotency-Key required, 201 create, 200 exact replay, 409 invalid state/conflict. Scope derived from authenticated session. Maker finance/report write, reviewer review, admin/auditor read; no new global privilege. API response demo flags and trace IDs. New read services billingPreview, customerOutstanding, annualSnapshot, complianceCalendar are candidates for G05 transport adapter. No MCP writes.
 
## Tests
Local: 13/13 domain tests passed. CI pending full Prisma migration/seed, typecheck/build, G01–G04 integration, tenant/full and native recovery with G04 records, Playwright all seven scenarios. No production or customer UAT; local Mac upgrade unobserved. Stop here after gate verification; G05 next.

## Verified G04 development gate — 19 December 2026 IST
Code d0768d525bc364ba1989f6f1990454d7b1fe2f62, GitHub Actions run 50365487453, job 155378358864, conclusion success. https://github.com/kunal1274/ssjns-nexus-enviro-bos/actions/runs/50365487453
First candidate run 50364986777 also passed. Final code separates a fresh report preview export from previously selected saved report review metadata, with a Playwright download assertion.

Observed logs (UTC):
```text
2026-12-18T18:54:54.3837359Z # pass 13
2026-12-18T18:55:03.3505615Z G01 C01/C17/C22 integration scenarios passed: scoped permits, evidence integrity/correction/hold, rule review, audit/outbox rollback, membership scope
2026-12-18T18:55:03.8617499Z G02 integration passed: versions, exact ledger, idempotency, role/site/tenant scope, ToR vs EC, expiry and capacity review
2026-12-18T18:55:06.7009386Z {"status":"ok","environment":"DEMO"}{"status":"ok","environment":"DEMO"}G03 integration passed: scoped master/contract/trip, duplicate barcode, aging/variance, independent review, treatment and disposal guards, safety/CAPA, daily register
2026-12-18T18:55:09.5483332Z {"status":"ok","environment":"DEMO"}{"status":"ok","environment":"DEMO"}G04 billing pricing/duplicate/review/payment, scoped receivables, annual mass balance and missing-data review block, immutable records passed
2026-12-18T18:55:12.4772581Z {"status":"ok","environment":"DEMO"}{"status":"ok","environment":"DEMO"}TENANT archive scope, sensitive-field redaction, RBAC, checksum, recovery and replay rejection passed
2026-12-18T18:55:16.0242355Z {"status":"ok","environment":"DEMO"}{"status":"ok","environment":"DEMO"}FULL application archive restored with original hashes into isolated DB
2026-12-18T18:55:25.8066875Z Native backup and isolated restore verified; existing-target restore refused
2026-12-18T18:55:53.3501409Z   ✓  1 tests/e2e/admin.spec.ts:3:1 › tenant administrator downloads and validates own backup and can copy installation commands (864ms)
2026-12-18T18:55:54.0776965Z   ✓  2 tests/e2e/admin.spec.ts:17:1 › barcode generator emits downloadable Code 128 PNG that decodes locally (720ms)
2026-12-18T18:55:54.7231453Z   ✓  3 tests/e2e/g01.spec.ts:2:1 › maker signs in, creates synthetic evidence and cannot see audit section (633ms)
2026-12-18T18:55:55.6126977Z   ✓  4 tests/e2e/g02.spec.ts:2:1 › project maker views real financials and records a project milestone (878ms)
2026-12-18T18:55:57.9991866Z   ✓  5 tests/e2e/g03.spec.ts:2:1 › guided journey navigates actual tabs and highlights controls, then records custody receipt (2.4s)
2026-12-18T18:55:58.8636679Z   ✓  6 tests/e2e/g04.spec.ts:4:1 › commercial journey highlights contract source and reconciles saved invoice (848ms)
2026-12-18T18:55:59.8447200Z   ✓  7 tests/e2e/g04.spec.ts:18:1 › annual reporting surfaces missing evidence and reviewed historical dataset (975ms)
2026-12-18T18:55:59.8915612Z   7 passed (8.1s)
```

Clean Prisma schema validation and migration/repeat seed; 13 domain tests, TypeScript, Vite build, G01–G04 REST/DB integration, tenant/full JSON restoration and native PostgreSQL Linux backup/restore (including G04 records), seven Playwright scenarios passed. Report preview export verified NOT_SUBMITTED, no stale review metadata. Local Mac Docker rebuild and customer/manual acceptance remain unobserved. L0 synthetic billing and report working papers only; C16 official field validation and regulatory submission not complete; no production approval. No merge. G05 read-only MCP next after local review.
