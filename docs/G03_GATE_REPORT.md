# G03 operations and guided journeys — L0 candidate
G02 CI-verified candidate accepted as development dependency by user instruction. G03 branch derives from latest G02; preserve main and prior branches. No production or legal authorisation.
## Implemented
- Synthetic HCF customer, agreement and category taxonomy (version SIM-2026-01), demo INR rates and three charging methods; billing intentionally next gate.
- Trip and vehicle/driver/service zone references, optional **simulated** GPS (missing unknown), reviewed demo label evidence; collection scheduling, overdue/explicit missed visit creates safety case. Typed scoped IDs and append-only unique barcode custody records, local/external demo strings (not official format).
- Receipt and retained exact decimal discrepancy, independent evidence-backed variance/age exception review, synthetic treatment record with mapped opaque demo method, readiness/evidence and test references, residue/recipient validity and acknowledgement; mass balance by barcode and daily UTC category register with downloadable demo CSV. No procedure/physical action instruction. No automatic real release.
- Safety incident/inspection/notice/near miss, restricted status-only worker checks, immediate notification indicator and illustrative 24-hour report timer, CAPA and independent closure with accepted evidence. No real regulatory notification.
- Three guided journeys: project budget/readiness, routine barcode custody, discrepancy and CAPA. Interactive clickable workflow nodes, step navigation, live target highlighting, reduced-motion support, role-aware instructions, browser-tab session resume storing only journey and step. No automatic form submission, reset or test-pass assertion. Synthetic reference fixtures include routine, variance, completed traces and incident/inspection.
- APIs use actor/site permission scopes, compound FKs, site-scoped mutation serialisation, atomic audit/outbox/idempotency and immutable events. Existing G01/G02 modules preserved.
## Checks
Local: node --experimental-strip-types --test tests/domain.test.ts (10 passed); Node syntax checks API, seed and REST test. Full Prisma migration, seed twice, TypeScript, Vite, G01–G03 integration and Playwright pending CI.
## Assumptions and remaining
Demo categories and methods not legal treatment matrix; sample fixture accepted evidence is explicitly fictional; real customer authorisation, barcode standard, equipment eligibility, data privacy, EHS rules/applicability, actual timestamps/measurement and downstream permits require customer discovery and verification. Demo age threshold and major-case timer reflect planned illustrative workflow only. No actual notification. Trip zone validation is string-match; no geofencing/live tracking. GPS point is synthetic zero/zero; no real location. No medical details, only restricted synthetic readiness codes. Site-wide write lock limits production scale; RLS/runtime DB credential isolation, rate limiting/refresh, actual field data and evidence files, corrections/reversals, evidence retention implementation, backup restore, complete report reconciliation, larger pagination and load tests pending. Manual missed-visit recording, not scheduler; multiple packages per collection; one receipt and one demo treatment per barcode; partial residual dispatch supported. No true batch mixing, real treatment/robot commands, external integrations or invoicing. OpenAPI draft and response conformance require later G05 verification. Journey progress is manual navigation, not proof of task completion; sample transactions persist and fresh barcode/safety case required to repeat a completed write.
## Upgrade
Back up existing PostgreSQL demo DB before applying additive migration 202612180003_operations. Never delete pgdata. For rollback, restore verified backup into a separate DB and validate with previous G02 branch; no destructive down migration. Gate boundary: review G03 after CI and local upgrade. G04 billing/reporting next.

## G03 CI verification — 18 December 2026
Code b586623fff166915f23d8d9a4dabed8838d15baf. GitHub Actions run 50349866792, job 155324039301: success. https://github.com/kunal1274/ssjns-nexus-enviro-bos/actions/runs/50349866792
Observed log excerpts:

```text
2026-12-18T17:30:00.7341753Z Applying migration `202612170001_foundation`
2026-12-18T17:30:00.7673046Z Applying migration `202612180001_compliance_foundation`
2026-12-18T17:30:00.7836290Z Applying migration `202612180002_project_controls`
2026-12-18T17:30:00.8200141Z Applying migration `202612180003_operations`
2026-12-18T17:30:00.8752158Z All migrations have been successfully applied.
2026-12-18T17:30:03.7152378Z # tests 10
2026-12-18T17:30:03.7153484Z # pass 10
2026-12-18T17:30:10.7886635Z ✓ built in 968ms
2026-12-18T17:30:12.7189484Z {"status":"ok","environment":"DEMO"}REST smoke passed
2026-12-18T17:30:13.3937414Z G01 C01/C17/C22 integration scenarios passed: scoped permits, evidence integrity/correction/hold, rule review, audit/outbox rollback, membership scope
2026-12-18T17:30:14.0908181Z G02 integration passed: versions, exact ledger, idempotency, role/site/tenant scope, ToR vs EC, expiry and capacity review
2026-12-18T17:30:17.1881666Z {"status":"ok","environment":"DEMO"}{"status":"ok","environment":"DEMO"}G03 integration passed: scoped master/contract/trip, duplicate barcode, aging/variance, independent review, treatment and disposal guards, safety/CAPA, daily register
2026-12-18T17:30:45.9709698Z   ✓  1 tests/e2e/g01.spec.ts:2:1 › maker signs in, creates synthetic evidence and cannot see audit section (776ms)
2026-12-18T17:30:46.9875294Z   ✓  2 tests/e2e/g02.spec.ts:2:1 › project maker views real financials and records a project milestone (995ms)
2026-12-18T17:30:49.4146442Z   ✓  3 tests/e2e/g03.spec.ts:2:1 › guided journey navigates actual tabs and highlights controls, then records custody receipt (2.4s)
2026-12-18T17:30:49.4648897Z   3 passed (5.3s)
```

Clean PostgreSQL migration, repeat seed, ten domain tests, TypeScript/Vite build, G01–G03 REST/DB integration and three browser scenarios passed. G03 guided browser scenario verified actual project navigation/highlights, persisted receipt, exception step and reviewer sign-in resume. Local database upgrade and manual/customer acceptance remain pending. No merge, deployment, actual operation or legal authorisation. G04 is next after review.
