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


## G05 local AI/MCP candidate — 19 December 2026
User authorized continuation toward MVP with architecture continuity. Feature branch feature/g05-ai-mcp extends verified G04 22cf891. Implemented 11 actual read-only MCP tools (10 business + permission-scoped discovery), local authenticated SDK Streamable HTTP adapter, live React tool explorer and sixth guided journey; append-only execution audit included in recovery manifest. Reuses project, operations and commercial read services. No external LLM, SQL, shell or device controls. G06 telemetry tools deferred until simulated records exist. Local domain tests 13/13; GitHub Actions integration verification pending. See docs/G05_MCP.md. No production launch or merge.

### G05 verification — passed
Code commit 1187c0b1ebdb0cce03c885edfb4c98b3cc1b3a3b; GitHub Actions run 50369166405 completed successfully (https://github.com/kunal1274/ssjns-nexus-enviro-bos/actions/runs/50369166405). Clean migration, repeat seed, 13 domain tests, TypeScript/build, G01–G04 REST integration, G05 actual MCP SDK permission and trace tests, tenant/full isolated app recovery, native Linux Compose recovery, and eight browser scenarios passed. No user MacBook upgrade, production security acceptance, live LLM or hardware integration verified. G06 simulated telemetry next.

## G06 simulated telemetry candidate — 19 December 2026
User authorized continuing from verified G05. Branch feature/g06-simulated-telemetry, G05 evidence commit c3345ee. Four additive models, strict simulator event writer, append-only raw sample and range/calibration reference, current freshness separated from period summaries, scoped equipment and monitoring queries, two more actual MCP tools, Monitoring & IoT menu, seventh guided journey. Distinct missing/overdue/stale/quality/unit/calibration/illustrative threshold alerts. Local 15/15 domain tests; full CI pending. No actual hardware, legal limits, statutory averages or external agent. See docs/G06_TELEMETRY.md. G07 verification next.

### G06 verification — passed
Verified code commit 3c015e173642cb2972f31ceeab9ee7b5c4a7524c; GitHub Actions run 50374427872 completed successfully (https://github.com/kunal1274/ssjns-nexus-enviro-bos/actions/runs/50374427872). Clean migration, repeat seed, 15 domain tests, TypeScript and Vite build, G01–G05 REST and real MCP regressions, G06 simulation quality/duplicate/append-only/tenant isolation and REST/MCP parity, tenant and full app recovery, native Linux Compose recovery, nine Playwright scenarios passed. No local MacBook upgrade, real device connectivity, legal certification, external LLM or production acceptance. G07 security and release/regression review next.

## G07 release assurance candidate — 19 December 2026
User authorized G07 from verified G06 f1eab89. Branch feature/g07-release-assurance. Local API guard, loopback host defaults, 15-minute JWT + active revocable single-process session, server-side UI logout, disabled/changed identity checks, verified existing append-only general audit & scoped audit/outbox FK; schema metadata aligned, unprivileged app containers, restore gate tightening, tracked-file hygiene, dependency audit and Compose smoke validation in CI. 26-control traceability matrix and production prerequisites in docs/G07_CONTROL_MATRIX.md and docs/G07_RELEASE_ASSURANCE.md. Full CI pending. No real operation, production signoff or merge.

First G07 isolated validation run 50376885725 failed at redundant audit/outbox constraint migration; repository foundation migration already had both FKs and audit immutable trigger. Removed redundant unaccepted candidate migration, retained original SQL and added schema relation metadata only. First npm advisory scan reported 1 critical and 7 high; compatible scanner-recommended Vite 7.3.8, Zod 4.6.7 and express-rate-limit 8.7.6 upgrades queued for full retest. Prisma 6 CLI/config dependency chain requires separately reviewed major upgrade; no claim of production clearance.

### G07 development verification — passed
Tested code 7115aa6d527c23c495803877b2b8b87ad4febbc8; Actions run 50378343862 both jobs success: https://github.com/kunal1274/ssjns-nexus-enviro-bos/actions/runs/50378343862. Pinned npm ci, migration/repeat seed, 15 domain tests, typecheck/build, G01–G07 REST/MCP/security, tenant/full application recovery, native Linux Compose recovery, nine Playwright and non-root isolated Docker deployment passed. Earlier redundant constraint and test-client Host failures corrected. No new SQL migration; 0 critical and 4 high linked Prisma advisories remain (production blocker). See docs/G07_GATE_REPORT.md, G07_CONTROL_MATRIX.md. Mac local and customer acceptance unobserved. No merge or production deployment; next G08 demo and proposal.

## G08 customer evaluation preparation — 19 December 2026
Branch feature/g08-client-evaluation from verified G07 dc5d1ba. Documentation only: docs/G08_CUSTOMER_EVALUATION.md covers 45-minute live demo, three synthetic scenarios, role switching, MCP/admin, preflight, evidence, fallback and pilot discovery. Corrected stale journey count and lockfile note. No runtime changes, no new tests required for documentation only; G07 tested baseline remains 7115aa6 (workflow 50378343862). Private client proposal/presentation kept off public repo. Local rehearsal, customer review, pricing, pilot acceptance, production security and deployment pending. No merge.


## G08A.1 control tower candidate — 19 December 2026
Branch feature/g08a-control-tower from G08 d9d8420. Updated CBWTF plan and 15 synthetic exception scenarios in docs/G08A_CBWTF_ENHANCEMENTS.md. New read-only scoped 7/30-day recorded operations summary, dual-view existing operations / expansion dashboard using current project/billing/calendar services, explicit NOT_CONNECTED regulatory status, four additional permission-aware persona journeys and tests. No migration or altered seeds; 30-day isolated fixture scale, sync queue, OCR/offline, shift assignment, batch outputs and tiered billing remain planned. CI and customer/local rehearsal pending; no merge or production approval.

## G08A.1 development verification — passed (19 December 2026)
Tested code `de3d6d7290a2ea2cc3eb14427fb4af29b836cb6c`; Actions [50443770427](https://github.com/kunal1274/ssjns-nexus-enviro-bos/actions/runs/50443770427), validate and compose-smoke succeeded. Verified pinned npm ci, repository hygiene, Prisma validation/generate/migrate/repeated seed, 15 domain tests, TypeScript checks, frontend build, G01–G07 REST/MCP/security, tenant/full logical recovery and native Linux backup/isolated recovery, nine Playwright tests (including new scoped control tower and owner/IT guide assertions), non-root local Compose startup. No new migration or dependency. Separate lint command not configured; tracked-file hygiene and typecheck ran. Four high Prisma-related advisories and zero critical remain; production launch blocked. No Mac local/customer acceptance, visual multi-device inspection or actual regulator integration tested. New 30-day fixture data and remaining enhancements intentionally pending G08A.2 onward. No merge.


## G08A UI refinement — candidate
Dedicated branch from G08A.1 verified code + gate notes. Reference-inspired, visually distinct Nexus Enviro theme, responsive sidebar, login, command center and consistent module styling; no new features, schema, data, endpoint or role change. Regression and real-frame screenshots integrated into existing G01 browser case. See docs/G08A_UI_REFINEMENT.md. G08A.2 remains next after visual review.

### G08A UI refinement — development verification passed (19 December 2026)
Code `7ea178d4a441e823c69d0f5df3aa2f93a94eda55`; Actions [50445072293](https://github.com/kunal1274/ssjns-nexus-enviro-bos/actions/runs/50445072293) validate and compose-smoke succeeded. 15/15 domain and nine Playwright cases, typecheck/build, G01–G07 integration/security/MCP, tenant/full and isolated native recovery, non-root Compose passed. Real login, operations desktop/mobile and expansion desktop/mobile screenshot evidence; original capex wrapping fixed with responsive exact INR sizing and asserted at 1440/390px. No schema, data, dependencies, features or permissions changed. Prior production advisory blocker and local/client acceptance remain open. See docs/G08A_UI_REFINEMENT.md. G08A.2 not started; await user review; no merge.
