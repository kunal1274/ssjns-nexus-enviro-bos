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
