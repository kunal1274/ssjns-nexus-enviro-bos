# G01 gate report — 17 December 2026
**Decision: HOLD for integration and acceptance.**

| Area | Current evidence | Status |
|---|---|---|
| G00 baseline / feature branch | local Git main baseline and feature branch | Prepared |
| PERN source | React login and permit list, Express endpoints, Prisma models and SQL migration, Docker and CI | Candidate; unrun |
| C01 | standalone tests reject draft/expired/ToR-only/insufficient scope, unknown applicability and same reviewer; existing scope unaffected | Unit passed; integration pending |
| C17 | standalone no-delete/correction model; SQL immutable evidence and audit triggers | Unit passed; persistence and correction API pending |
| C22 | standalone site, tenant, permission and maker/checker tests; scoped REST source | Unit passed; real REST/DB tests pending |
| Security | short-lived bearer token, server-side membership checks, scrypt, rate limit, restricted local ports | Source only; security review pending |
| Rules | draft rule creation/read and version uniqueness | Source only; review/effective selection and production applicability pending |
| Evidence | seed metadata with placeholder hash, foreign keys, immutable trigger | Source only; real file upload, digest verification, append correction and access logging pending |
| Audit/outbox | draft/review transactions write audit and outbox atomically in source | DB verification pending; worker deferred |
| REST | draft human-readable endpoint catalogue | OpenAPI and conformance pending |
| UI | login/site selector/permit list source | browser validation, accessible forms, role/permit/rule admin pending |
| CI | workflow and REST smoke tests written | not run |

Executed: `npm test`: 6 passed / 0 failed; `tsc --strict --noEmit --target ES2022 packages/domain/index.ts`: passed. Logs in evidence/. Full npm registry lookup failed EAI_AGAIN (DNS); Docker and PostgreSQL server binaries unavailable. No dependency install, Prisma validation/migration, seed, API integration, browser rendering, vulnerability scan or full workspace typecheck/build was run. No lockfile generated. Exact dependency versions are proposals pending installation and security verification.

Design choices: G01 groups company name on site rather than implementing independent company master; full organisation administration remains pending. Short-lived access-only session (no refresh tokens yet). Prisma SQL migration includes custom checks and immutable triggers; review schema drift with actual DB. Application-level tenant scoping; PostgreSQL RLS and non-owner runtime/migration credential separation still pending. Seed verification status is synthetic, not legal. Scope decision is a domain prototype only, not wired to an activation endpoint. Evidence retention prototype is stricter than minimum (no delete); legal hold and append correction need validated workflows. Do not use demo permit review to authorise machinery. Actual site permits and EHS approval required before production.

## Required next action: G01 verification / completion (not G02)
Install dependencies and generate lockfile; run Prisma validate and migration on clean PostgreSQL; seed twice; fix compile/build errors; check schema drift; test all endpoints with two tenants and multiple sites; test SQL mutation denial and cross-site evidence linkage; implement separate company master, evidence correction/upload integrity, permission admin, scoped rule review and legal hold, OpenAPI and Playwright; verify least privilege, transactional rollback, authentication/session abuse, audit and outbox consistency. Update RTM with exact test logs. Do not mark C01/C17/C22 complete until all applicable controls have evidence. No production deployment, physical actuation, or remote repo creation without approval.

## 18 December update — local and CI evidence
Commit 0f42a8f includes OpenSSL correction. GitHub Actions run 50336949588 is successful (job 155279108788), and supplied MacBook logs show repeat migration check, seed, API startup and health status OK. This supersedes the earlier environment blocker for the baseline; it does not verify later changes. G01 extension includes company backfill, synthetic text evidence with digest and review, append-only correction and hold, effective rule selection and permit eligibility API, fixed-role synthetic account creation, role-filtered UI, OpenAPI draft and additional integration and browser tests. See PROJECT_STATE.md. New controls are pending verification; do not mark G01 passed. Keep existing pgdata; use forward migration, backup before applying. No production operations.
