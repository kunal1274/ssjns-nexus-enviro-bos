# G03 enhancement — on-premise administration and actual barcode tools
Parent: verified G03 operations and guided journeys; preserve main. Scope: role-gated administration, scoped application snapshots and recovery-only restore; native PostgreSQL scripts; OS-aware copyable command guides; Code 128 generation and image/camera decoding. No hosting/prod deployment or G04 billing scope.
- REST: /api/v1/sites/:siteId/admin/capabilities, /backup, /restore/validate, /restore. Permissions, hash/shape/migration scope validation, atomic recovery into configured empty separate database, audited actions.
- Tenant archive omits passwords; full app archive includes them. Native full DB archive scripts separate. No shell execution, live replacement, production sign-off, regulated barcode claim.
- Files: apps/api/src/admin-backup.ts, apps/web/src/administration.tsx, apps/web/src/barcode.tsx, scripts/*, docs/ON_PREMISE_ADMIN.md.
- Local domain tests: 10/10 passed; Bash syntax checked. Full integration/UI/native-script verification pending CI; no macOS/Windows physical camera/USB/print check. Review required before continuing to G04.

First CI run 50357461761: TypeScript/Vite build, G01–G03 REST, tenant and full logical restoration, Linux native archive/restoration, tenant-admin UI and previous three browser journeys passed. Barcode browser test generated a local ID and PNG control but timed out on the wrong accessible field label; corrected test to use the actual "Unique demo barcode" field and rerun. Added Docker context exclusions for archive files.
