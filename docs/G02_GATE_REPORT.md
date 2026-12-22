# G02 Project control — L0 candidate
Scope: G00 WBS 06–07 and C02–C04/C25. Builds on CI-verified G01 candidate; user authorised proceeding, but existing MacBook upgrade and customer review have not been observed. No production approval. Preserve G00 main and G01 candidate.
## Implemented
- Project master and hierarchical WBS, start/due dates, progress, delayed milestones, visual schedule.
- Versioned full-budget drafts, separate reviewer approval, only one active baseline; superseded history retained.
- Single-WBS PO commitments and append-only demo costs, exact INR decimal arithmetic, PO application reduces outstanding commitment (no double count), direct cost, available budget can go negative to expose overrun. No general ledger posting.
- Scope-linked approvals/conditions: EC, ToR, EIA, hearing, CTE/CTO, BMW authorisation/modification. Type and scope checks, matching reviewed evidence, due/expiry flags, 30-day illustrative warning horizon. Actual applicability/authorised capacity UNKNOWN. A capacity change raises another review condition, never changes a permit; no real activation.
- API scope/permission, transactional audit, outbox, idempotency receipt; compound foreign keys and immutable financial entries. Project mutation serialisation prevents parallel PO over-application. UI uses the same REST contract.
## Gate checks
Local Node domain tests: 8 passed; syntax checks for API/seed/test passed. Full PostgreSQL, Prisma validation, typecheck, Vite and browser tests pending CI. Existing DB upgrade and customer acceptance pending. No production readiness.
## Assumptions/exclusions
Synthetic ₹4 crore illustrative allocation, ₹50 lakh example PO, ₹20 lakh example posted demo cost; NOT actual Ayush spend, actual approved budget, or actual capacity. Single currency INR, one commitment line per PO, no tax, invoice matching, cancellation/variation, accrual, reversal workflow, funds-control enforcement, physical plant controls or regulatory submissions. Draft baseline is immutable after creation; replace with newer version. Open commitment excludes posted costs; actual overrun is visible, not silently clipped. Work progress is manually entered, not rolled up or dependency-scheduled. Compliance checklist is a demo discovery list, not universal legal applicability. Readiness never asserts EC or actual permission; no external integrations. Production RLS, session hardening, backup restore certification, legal applicability, evidence file storage and full approval/reversal workflows remain pending.
## Upgrade/rollback
Before upgrade, back up existing DB with pg_dump. Apply only forward migration 202612180002_project_controls on the G02 branch. Do not delete pgdata; for rollback use prior G01 code only after testing compatibility, or restore verified backup to a separate DB and validate before switching. No automatic destructive down migration.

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
