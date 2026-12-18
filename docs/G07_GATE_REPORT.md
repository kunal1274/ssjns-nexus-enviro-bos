# G07 release assurance verification — 19 December 2026 IST

**Development gate: PASS — synthetic, local L0 MVP only. Production security and customer acceptance: NOT PASSED.**  
Branch `feature/g07-release-assurance`, tested commit `7115aa6d527c23c495803877b2b8b87ad4febbc8` (G06 verified baseline f1eab8956c391c62b38102ed828d8936f5811c7a).  
[GitHub Actions run 50378343862](https://github.com/kunal1274/ssjns-nexus-enviro-bos/actions/runs/50378343862): both jobs succeeded, validate 155423510229, compose-smoke 155423509915.

## Verified
- Repository hygiene (selected patterns; not comprehensive secret scan), pinned npm ci from committed lockfile, Prisma validation and existing migrations, repeated seed, 15 domain tests, TypeScript and build.
- All G01–G06 scoped business, compliance, commercial, actual MCP and simulated telemetry regressions; G07 real hostile Host header and Origin rejection, no-store/trace, forged/revoked sessions and credential/role changes, role and tenant isolation; audit immutability and outbox scope; no actuator or regulator submission endpoint. Production startup refuses.
- Tenant/full app archive recovery into isolated databases (checksum, RBAC, redaction, no replay); native PostgreSQL Compose backup/restore and existing-target refusal.
- Nine Playwright scenarios including guided workflows, barcode/download/decode, and sign-out replay denial.
- Independent Linux Docker Compose build, actual non-root API and web, health through loopback including web proxy. No deployment beyond isolated runner.
- Full run logs are retained as action evidence. Raw UTC excerpts:

```text
2026-12-18T20:07:27.0741043Z dependency-audit.json: {"info":0,"low":0,"moderate":0,"high":4,"critical":0,"total":4}
2026-12-18T20:07:27.0754314Z dependency-audit-runtime.json: {"info":0,"low":0,"moderate":0,"high":4,"critical":0,"total":4}
2026-12-18T20:07:34.7175525Z # pass 15
2026-12-18T20:07:48.9859614Z G01 C01/C17/C22 integration scenarios passed: scoped permits, evidence integrity/correction/hold, rule review, audit/outbox rollback, membership scope
2026-12-18T20:07:49.6759406Z G02 integration passed: versions, exact ledger, idempotency, role/site/tenant scope, ToR vs EC, expiry and capacity review
2026-12-18T20:07:52.7618838Z {"status":"ok","environment":"DEMO"}{"status":"ok","environment":"DEMO"}G03 integration passed: scoped master/contract/trip, duplicate barcode, aging/variance, independent review, treatment and disposal guards, safety/CAPA, daily register
2026-12-18T20:07:55.7160156Z {"status":"ok","environment":"DEMO"}{"status":"ok","environment":"DEMO"}G04 billing pricing/duplicate/review/payment, scoped receivables, annual mass balance and missing-data review block, immutable records passed
2026-12-18T20:07:58.8188639Z {"status":"ok","environment":"DEMO"}{"status":"ok","environment":"DEMO"}G05 real MCP SDK: 13 tools, REST parity, permissions, tenant/site isolation, strict inputs, audit immutability, no business writes verified
2026-12-18T20:08:01.8835842Z {"status":"ok","environment":"DEMO"}{"status":"ok","environment":"DEMO"}G06 simulated telemetry: quality, calibration, missing/stale/overdue, duplicate integrity, append-only, isolation, REST/MCP parity verified
2026-12-18T20:08:04.8092794Z {"status":"ok","environment":"DEMO"}{"status":"ok","environment":"DEMO"}G07: local host/origin, no-cache/error trace, token registry, revoke, changed identity, dynamic memberships, role and client scope, backup/actuation denial, immutable audit and scoped outbox verified
2026-12-18T20:08:09.5113855Z {"status":"ok","environment":"DEMO"}{"status":"ok","environment":"DEMO"}TENANT archive scope, sensitive-field redaction, RBAC, checksum, recovery and replay rejection passed
2026-12-18T20:08:13.7508800Z {"status":"ok","environment":"DEMO"}{"status":"ok","environment":"DEMO"}FULL application archive restored with original hashes into isolated DB
2026-12-18T20:08:26.9984311Z Native backup and isolated restore verified; existing-target restore refused
2026-12-18T20:09:07.9880096Z   9 passed (12.5s)
2026-12-18T20:07:45.7356259Z Non-root API/web and Vite-to-API proxy verified on loopback; isolated CI volume removed only on this runner.
```

## Corrected first candidates
- Run 50376885725 failed at redundant new audit/outbox constraints; original G01 foundation already had those constraints and immutable trigger. Removed unaccepted candidate migration without changing applied SQL. G07 has no new SQL migration.
- Run 50377318170 passed Compose smoke plus earlier regression, then failed a hostile Host assertion because fetch rewrote the header. Replaced test with native HTTP wire header; the server guard was retained. Final run green.
- Initial scan 1 critical and 7 high; compatible scanner-recommended upgrades Vite 7.3.8, Zod 4.6.7 and express-rate-limit 8.7.6. Final full and runtime-only npm audit counts both 0 critical, 4 high, 0 moderate/low/info. Remaining linked Prisma 6/config/deepmerge-ts/effect chain; scanner requests Prisma 7.10.1 major upgrade. This is **not a clean dependency audit**; remediate and perform regression before production. Lockfile generated from successful dependency install CI and validated using npm ci. Mac arm64 optional dependencies present; actual local Mac/Windows acceptance not observed.

## Boundaries
Local synthetic demo only, not open to network or real customer data; public GitHub should be private before adding any customer information. Single-node in-process session, no durable revocation/SSO/MFA, no HTTPS production gateway or RLS/separate runtime DB user. No external LLM, actual IoT/robotics, regulator connectivity, statutory certification or real ERP posting. Review legal controls and customer UAT. See G07_CONTROL_MATRIX.md and G07_RELEASE_ASSURANCE.md. No merge, no production deployment; preserve database, native backup first, do not delete volumes. G08 client demo/proposal is next after local verification.
