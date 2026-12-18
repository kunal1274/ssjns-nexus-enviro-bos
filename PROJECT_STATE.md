# Nexus Enviro BOS — Project state
## Authoritative gate
G00 baseline `main` 26488da. Active development `feature/g01-foundation`. Local startup at 0f42a8f verified via customer-supplied Docker logs and health response; GitHub Actions run 50336949588 completed successfully (migrations, repeat seed, unit tests, typecheck, build, REST smoke).
G01 extension in review: separate company master, scoped site permissions, synthetic text evidence/digest and independent review, append-only corrections and legal holds, scoped rule review/effective selection, demo permit scope check, fixed-role demo account creation and role-aware UI. New forward migration, REST/DB integration scenarios, Playwright smoke and draft OpenAPI added. New changes require CI and local validation; do not infer pass from previous CI.
## Remaining gate work
Production readiness is BLOCKED. Validate migrations on existing and clean DB; review Prisma/SQL drift and lockfile, security hardening incl. RLS/non-owner runtime role, token refresh/revocation, complete user lifecycle and membership change/deactivation, company/site administration, evidence file storage and approved retention/hold release, broader conformance/Playwright and dependency checks. All legal applicability and actual permits pending. No G02 or actual utilisation before acceptance.
## Later MVP roadmap
G02 project control, G03 waste operations + EHS/incident/CAPA, G04 draft billing and reporting, G05 read-only MCP/AI, G06 simulated telemetry, G07 security/regression, G08 demo.
