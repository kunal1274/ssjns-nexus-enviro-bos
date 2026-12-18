# Nexus Enviro BOS — Project state
## Authoritative gate
G00 baseline `main` 26488da. Active development `feature/g01-foundation`. Local startup at 0f42a8f verified via customer-supplied Docker logs and health response; GitHub Actions run 50336949588 completed successfully (migrations, repeat seed, unit tests, typecheck, build, REST smoke).
G01 extension implemented and CI-verified at c88fcbc; local upgrade pending: separate company master, scoped site permissions, synthetic text evidence/digest and independent review, append-only corrections and legal holds, scoped rule review/effective selection, demo permit scope check, fixed-role demo account creation and role-aware UI. New forward migration, REST/DB integration scenarios, Playwright smoke and draft OpenAPI added. CI run 50339516814 passed migrations, repeat seed, six domain tests, typecheck, build, REST/DB integration and one Playwright browser scenario. Local upgrade and acceptance review pending.
## Remaining gate work
Production readiness is BLOCKED. Validate migrations on existing and clean DB; review Prisma/SQL drift and lockfile, security hardening incl. RLS/non-owner runtime role, token refresh/revocation, complete user lifecycle and membership change/deactivation, company/site administration, evidence file storage and approved retention/hold release, broader conformance/Playwright and dependency checks. All legal applicability and actual permits pending. No G02 or actual utilisation before acceptance.
## Later MVP roadmap
G02 project control, G03 waste operations + EHS/incident/CAPA, G04 draft billing and reporting, G05 read-only MCP/AI, G06 simulated telemetry, G07 security/regression, G08 demo.

## CI verification — 18 December 2026
Code commit: c88fcbc273302c8b06c87b688fb3fcccd0d9b723. GitHub Actions run 50339516814, job 155288012039: success. https://github.com/kunal1274/ssjns-nexus-enviro-bos/actions/runs/50339516814
Actual observed log excerpts (control run; synthetic data):
2026-12-18T16:35:11.8650500Z Applying migration `202612180001_compliance_foundation`
2026-12-18T16:35:11.8764253Z All migrations have been successfully applied.
2026-12-18T16:35:13.7728577Z # tests 6
2026-12-18T16:35:13.7729307Z # pass 6
2026-12-18T16:35:17.4147283Z ✓ built in 597ms
2026-12-18T16:35:18.9531859Z {"status":"ok","environment":"DEMO"}REST smoke passed
2026-12-18T16:35:19.4395159Z G01 C01/C17/C22 integration scenarios passed: scoped permits, evidence integrity/correction/hold, rule review, audit/outbox rollback, membership scope
2026-12-18T16:35:57.7631785Z   ✓  1 tests/e2e/g01.spec.ts:2:1 › maker signs in, creates synthetic evidence and cannot see audit section (683ms)
2026-12-18T16:35:57.7946023Z   1 passed (3.3s)
CI tested clean PostgreSQL, repeat seed, unit, typecheck, UI build, extended REST/DB and one browser smoke path. Existing MacBook DB upgrade and broader tests still require verification. No legal or production authorisation.

## G02 candidate advancement — 18 December 2026
User authorised proceeding with MVP. G01 clean CI verification is accepted as the development dependency for G02 L0 only; local upgraded G01 database and formal acceptance remain pending. G02 development on feature/g02-project-controls, derived from G01 candidate; main remains G00. No merge, no deployment. Project WBS, schedule, cost/commitment ledger, baseline reviewer workflow, readiness/condition tracker and capacity change review now implemented as G02 candidate. See docs/G02_GATE_REPORT.md and docs/G02_API.md. CI and customer/local validation pending; not production compliant. G03 remains next gate after G02 review.

## G02 CI verification — 18 December 2026
Code commit 66bd1d9acba2d5ccfd2e584408b94878d4d05c56. GitHub Actions run 50344456724, job 155305287205: success. https://github.com/kunal1274/ssjns-nexus-enviro-bos/actions/runs/50344456724
First run 50343895873 passed migrations, seed, typecheck, build and REST integrations but failed both Playwright scenarios at sign-in. CI server process isolation was corrected; the application login rate limit was not relaxed. Retry passed all steps. Observed log excerpts:

```text
2026-12-18T17:01:35.5525925Z Applying migration `202612170001_foundation`
2026-12-18T17:01:35.5720443Z Applying migration `202612180001_compliance_foundation`
2026-12-18T17:01:35.5811353Z Applying migration `202612180002_project_controls`
2026-12-18T17:01:35.6036385Z All migrations have been successfully applied.
2026-12-18T17:01:37.5029138Z # tests 8
2026-12-18T17:01:37.5029692Z # pass 8
2026-12-18T17:01:41.5548624Z ✓ built in 611ms
2026-12-18T17:01:43.1600685Z {"status":"ok","environment":"DEMO"}REST smoke passed
2026-12-18T17:01:43.6351004Z G01 C01/C17/C22 integration scenarios passed: scoped permits, evidence integrity/correction/hold, rule review, audit/outbox rollback, membership scope
2026-12-18T17:01:44.1090185Z G02 integration passed: versions, exact ledger, idempotency, role/site/tenant scope, ToR vs EC, expiry and capacity review
2026-12-18T17:02:34.8668615Z   ✓  1 tests/e2e/g01.spec.ts:2:1 › maker signs in, creates synthetic evidence and cannot see audit section (620ms)
2026-12-18T17:02:35.6512166Z   ✓  2 tests/e2e/g02.spec.ts:2:1 › project maker views real financials and records a project milestone (770ms)
2026-12-18T17:02:35.6768579Z   2 passed (4.1s)
```

G02 L0 development checks passed on clean CI; existing MacBook upgrade, broader scenario testing and customer demo acceptance remain pending. No production or legal readiness. No merge/deployment. OpenAPI draft: docs/openapi.g02.json. G03 is next after review.

## G03 candidate advancement
User authorised G03 plus reusable interactive user journeys. G02 clean CI accepted as development dependency only; local upgrade/acceptance not observed. New feature/g03-operations-journeys branch from verified G02. Implemented synthetic customer/contracts, collection/trip/barcode/receipt/reconciliation, treatment/disposal records, incidents/safety/CAPA, daily register, sample fixtures and three scenario guides with live highlights and role-switch session resume. docs/G03_GATE_REPORT.md, docs/G03_API.md, docs/GUIDED_JOURNEYS.md. Local 10 unit tests passed; full CI pending. No production compliance or real operational commands. G04 next after review.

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

## G03 on-premise administration enhancement
User authorized manual tenant/full backup, file upload and recovery, local installation/Docker command guides and functional barcode tools. Branch feature/g03-admin-onprem extends verified G03; no merge. Implemented separate deployment role, JSON scope checks and recovery into an empty isolated database, native PostgreSQL Bash/PowerShell scripts, Code 128 PNG and local barcode image/camera scanning. Local domain tests 10/10; Bash syntax checked. CI verification pending. See docs/ON_PREMISE_ADMIN.md and docs/G03_ADMIN_GATE_REPORT.md. G04 remains next after review.

## G03 administration CI verification — 18 December 2026
Code f88d32c1481ebf0f30b0a92193e9220a29837461; GitHub Actions run 50358271233, job 155353274568: success. https://github.com/kunal1274/ssjns-nexus-enviro-bos/actions/runs/50358271233

Observed log excerpts:

```text
2026-12-18T18:15:35.2371380Z # pass 10
2026-12-18T18:15:45.6490323Z G01 C01/C17/C22 integration scenarios passed: scoped permits, evidence integrity/correction/hold, rule review, audit/outbox rollback, membership scope
2026-12-18T18:15:46.2997904Z G02 integration passed: versions, exact ledger, idempotency, role/site/tenant scope, ToR vs EC, expiry and capacity review
2026-12-18T18:15:49.3427549Z {"status":"ok","environment":"DEMO"}{"status":"ok","environment":"DEMO"}G03 integration passed: scoped master/contract/trip, duplicate barcode, aging/variance, independent review, treatment and disposal guards, safety/CAPA, daily register
2026-12-18T18:15:52.8083849Z {"status":"ok","environment":"DEMO"}{"status":"ok","environment":"DEMO"}TENANT archive scope, sensitive-field redaction, RBAC, checksum, recovery and replay rejection passed
2026-12-18T18:15:56.7606284Z {"status":"ok","environment":"DEMO"}{"status":"ok","environment":"DEMO"}FULL application archive restored with original hashes into isolated DB
2026-12-18T18:16:06.9558543Z Native backup and isolated restore verified; existing-target restore refused
2026-12-18T18:16:36.9084967Z   ✓  1 tests/e2e/admin.spec.ts:3:1 › tenant administrator downloads and validates own backup and can copy installation commands (995ms)
2026-12-18T18:16:37.7183759Z   ✓  2 tests/e2e/admin.spec.ts:17:1 › barcode generator emits downloadable Code 128 PNG that decodes locally (800ms)
2026-12-18T18:16:38.4279827Z   ✓  3 tests/e2e/g01.spec.ts:2:1 › maker signs in, creates synthetic evidence and cannot see audit section (693ms)
2026-12-18T18:16:39.4187614Z   ✓  4 tests/e2e/g02.spec.ts:2:1 › project maker views real financials and records a project milestone (976ms)
2026-12-18T18:16:42.0166311Z   ✓  5 tests/e2e/g03.spec.ts:2:1 › guided journey navigates actual tabs and highlights controls, then records custody receipt (2.6s)
2026-12-18T18:16:42.0586293Z   5 passed (7.0s)
```

Prisma validation, clean migration/repeat seed, ten domain tests, TypeScript and Vite bundle, G01–G03 REST, tenant/full recovery, Linux Compose native backup/restore and all five browser scenarios passed. The prior browser failure was a test locator mismatch corrected in this revision. Docker image build on the user's MacBook, Windows PowerShell/native hardware, camera/USB/label printing, real customer deployment and production acceptance remain unverified. The browser test verifies OS-specific commands are displayed; clipboard permissions need manual acceptance. No production certification or merge. Next G04 after local review.


## G04 commercial/reporting candidate — 19 December 2026
User accepted G03 limitations, confirmed planned full-product architecture extension. Branch feature/g04-commercial-reporting from b647d85. Additive billing, draft, independent review, demo receipts, calendar and annual working paper, new synthetic historical fixtures and two additional guided journeys. Exact scoped audit/outbox, immutable source lines, recovery manifest extended. See docs/G04_ARCHITECTURE_CONTINUITY.md and docs/G04_GATE_REPORT.md. Local 13/13 domain tests; full CI pending. Official Form IV not certified or submitted; no statutory posting or actual payment. G05 MCP read-only adapter next after review.
