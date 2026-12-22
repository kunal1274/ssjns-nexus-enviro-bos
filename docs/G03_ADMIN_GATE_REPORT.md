# G03 enhancement — on-premise administration and actual barcode tools
Parent: verified G03 operations and guided journeys; preserve main. Scope: role-gated administration, scoped application snapshots and recovery-only restore; native PostgreSQL scripts; OS-aware copyable command guides; Code 128 generation and image/camera decoding. No hosting/prod deployment or G04 billing scope.
- REST: /api/v1/sites/:siteId/admin/capabilities, /backup, /restore/validate, /restore. Permissions, hash/shape/migration scope validation, atomic recovery into configured empty separate database, audited actions.
- Tenant archive omits passwords; full app archive includes them. Native full DB archive scripts separate. No shell execution, live replacement, production sign-off, regulated barcode claim.
- Files: apps/api/src/admin-backup.ts, apps/web/src/administration.tsx, apps/web/src/barcode.tsx, scripts/*, docs/ON_PREMISE_ADMIN.md.
- Local domain tests: 10/10 passed; Bash syntax checked. Full integration/UI/native-script verification pending CI; no macOS/Windows physical camera/USB/print check. Review required before continuing to G04.

First CI run 50357461761: TypeScript/Vite build, G01–G03 REST, tenant and full logical restoration, Linux native archive/restoration, tenant-admin UI and previous three browser journeys passed. Barcode browser test generated a local ID and PNG control but timed out on the wrong accessible field label; corrected test to use the actual "Unique demo barcode" field and rerun. Added Docker context exclusions for archive files.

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
