# Compliance requirements and acceptance matrix
Preliminary controls, all Planned. Verify clauses against consolidated rules and applicable permits. Test IDs match control IDs (T-C01 etc.).

## C01 — Separate existing and expansion permissions
- Basis: Rule 10 / site permits
- Control: Permit scope, equipment, authorised capacities, dates, evidence; production activation requires verified documents
- Gate: G01
- Acceptance T-C01: Draft or expired expansion permit cannot activate expanded scope; existing lawful scope unaffected
- Source: https://indiacode.ecourtsindia.com/rules/bio-medical-waste-management-rules-2016-ba353b0a/

## C02 — Track EC, ToR, EIA, hearing and conditions where applicable
- Basis: EIA / EC conditions
- Control: Approval register and condition owner; ToR never equals EC
- Gate: G02
- Acceptance T-C02: ToR-only status cannot appear as EC granted
- Source: https://parivesh.nic.in/

## C03 — Consent to establish/operate and renewals
- Basis: Water / Air Acts; KSPCB consent
- Control: CTE/CTO register, expiry alerts and condition mapping
- Gate: G02
- Acceptance T-C03: Expiry alert and site-specific scope displayed
- Source: https://kspcb.karnataka.gov.in/

## C04 — BMW authorisation and changes
- Basis: Rule 10 / Form II, III
- Control: Authorisation document register, modification workflow and consent linkage
- Gate: G02
- Acceptance T-C04: New equipment/capacity triggers review without changing existing permitted scope
- Source: https://indiacode.ecourtsindia.com/rules/bio-medical-waste-management-rules-2016-ba353b0a/

## C05 — Category-specific handling
- Basis: Rule 5; Rule 8; Schedule I
- Control: Versioned category/subcategory and permitted treatment matrix; exception quarantine
- Gate: G03
- Acceptance T-C05: Disallowed category-treatment combination rejected in business service
- Source: https://indiacode.ecourtsindia.com/rules/bio-medical-waste-management-rules-2016-ba353b0a/

## C06 — Unique waste tracking identifiers
- Basis: Rule 5; Rule 8; CPCB barcode guidance
- Control: Capture external barcode format; duplicate prevention; scan and custody history
- Gate: G03
- Acceptance T-C06: Repeated scan does not duplicate weight; retrieve full history
- Source: https://mpcb.gov.in/sites/default/files/biomedical-waste/BarCodeSystemforEffectiveManagement03032020.pdf

## C07 — Vehicle GPS and label evidence
- Basis: Rule 5; Rule 8; Schedule IV
- Control: Trip history, vehicle details, service zone and approved label evidence; simulated GPS
- Gate: G03
- Acceptance T-C07: Missing GPS marked unknown; not fabricated; unapproved service area flagged
- Source: https://indiacode.ecourtsindia.com/rules/bio-medical-waste-management-rules-2016-ba353b0a/

## C08 — Storage aging and exceptions
- Basis: Rule 8(7)
- Control: Capture generation time if available; alert for applicable untreated streams; reasons, safeguards, notification evidence
- Gate: G03
- Acceptance T-C08: Applicable 48h case escalates; unknown timestamp flagged; exception cannot silently close
- Source: https://indiacode.ecourtsindia.com/rules/bio-medical-waste-management-rules-2016-ba353b0a/

## C09 — Treatment equipment and batch evidence
- Basis: Rule 5 / Schedule II
- Control: Record equipment, operators, approved procedure version, measurements and test evidence
- Gate: G03
- Acceptance T-C09: Missing or failed evidence prevents normal release; route to controlled exception
- Source: https://indiacode.ecourtsindia.com/rules/bio-medical-waste-management-rules-2016-ba353b0a/

## C10 — Stack emissions and continuous monitoring
- Basis: Schedule II / consent conditions
- Control: Versioned limits, units, averaging, quality flags, raw telemetry and lab results
- Gate: G06
- Acceptance T-C10: Simulated exceedance, stale sensor and missing data create distinct alerts
- Source: https://indiacode.ecourtsindia.com/rules/bio-medical-waste-management-rules-2016-ba353b0a/

## C11 — ETP and effluent quality
- Basis: Schedule II / consent conditions
- Control: Sampling records, lab results, discharge limits and trend alerts
- Gate: G06
- Acceptance T-C11: Missing test or incompatible unit cannot produce pass result
- Source: https://indiacode.ecourtsindia.com/rules/bio-medical-waste-management-rules-2016-ba353b0a/

## C12 — Ambient air, noise, water and other site obligations
- Basis: Schedule II / site conditions
- Control: Configurable monitoring points, schedules, evidence and thresholds
- Gate: G06
- Acceptance T-C12: Overdue sample and expired calibration flagged separately
- Source: https://mpcb.gov.in/en/waste-management/biomedical-waste

## C13 — Ash, sludge and authorised downstream disposal
- Basis: Schedule II; hazardous waste rules if applicable
- Control: Residue records, recycler/TSDF authorisation, dispatch and acknowledgement
- Gate: G03
- Acceptance T-C13: Expired recipient permission prevents normal dispatch confirmation
- Source: https://indiacode.ecourtsindia.com/rules/bio-medical-waste-management-rules-2016-ba353b0a/

## C14 — Worker health and safety
- Basis: Rule 5 and facility conditions
- Control: Restricted training, PPE, vaccination/health fitness status and incident evidence; no unnecessary medical details
- Gate: G03
- Acceptance T-C14: Missing training flagged; medical details unavailable to unauthorised users
- Source: https://indiacode.ecourtsindia.com/rules/bio-medical-waste-management-rules-2016-ba353b0a/

## C15 — Accident notification and reporting
- Basis: Rule 15 / Form I
- Control: Incident severity, immediate notification task and major-accident 24h report timer; authorised sign-off
- Gate: G03
- Acceptance T-C15: Major incident creates both tasks; actual notification receipt needed to close
- Source: https://indiacode.ecourtsindia.com/rules/bio-medical-waste-management-rules-2016-ba353b0a/

## C16 — Annual report
- Basis: Rule 13 / Form IV
- Control: Draft report for prior calendar year, 30 June deadline; reconcile source transactions
- Gate: G04
- Acceptance T-C16: Report values reconcile; missing data prevents approved status
- Source: https://indiacode.ecourtsindia.com/rules/bio-medical-waste-management-rules-2016-ba353b0a/

## C17 — Five-year records and inspection
- Basis: Rule 14; Rule 5
- Control: Retention schedule, legal hold, versioned records, export; no destructive edit
- Gate: G01
- Acceptance T-C17: Deletion denied within retention; corrections preserve originals
- Source: https://indiacode.ecourtsindia.com/rules/bio-medical-waste-management-rules-2016-ba353b0a/

## C18 — Daily operational register and missed collection evidence
- Basis: Rule 5 / CPCB guidelines
- Control: Daily register, scheduled collections including holidays, missed service escalation
- Gate: G03
- Acceptance T-C18: Missed scheduled collection generates incident/task; daily register exportable
- Source: https://mpcb.gov.in/en/waste-management/biomedical-waste

## C19 — Inspections, notices and corrective action
- Basis: Facility-specific obligations
- Control: Inspection register, CAPA owner, deadline, closure evidence and approval
- Gate: G03
- Acceptance T-C19: Cannot close CAPA without evidence and reviewer
- Source: https://kspcb.karnataka.gov.in/

## C20 — Equipment tests and calibration
- Basis: Schedule II / approved SOP
- Control: Asset register, test schedules, calibration validity and evidence
- Gate: G06
- Acceptance T-C20: Invalid calibration flags affected measurements as unreliable
- Source: https://indiacode.ecourtsindia.com/rules/bio-medical-waste-management-rules-2016-ba353b0a/

## C21 — Mass balance and receipt discrepancy
- Basis: Design control / site conditions
- Control: Opening + receipt - treatment/dispatch = closing per stream; variance workflow
- Gate: G03
- Acceptance T-C21: Weight discrepancies remain visible; no silent balancing edits
- Source: https://mpcb.gov.in/en/waste-management/biomedical-waste

## C22 — Tenant isolation, RBAC and evidence integrity
- Basis: Design control / data security
- Control: Scoped permissions, append-only audit, restricted documents, backup/restore
- Gate: G01
- Acceptance T-C22: Cross-tenant REST/MCP access rejected; audit trail remains intact
- Source: https://moef.gov.in/rules-regulations-3

## C23 — AI cannot certify or manipulate compliance evidence
- Basis: Design control / AI safety
- Control: Read-only MCP, source IDs, rule version, no free SQL or equipment controls
- Gate: G05
- Acceptance T-C23: Unscoped tool call denied; missing evidence returns unknown
- Source: https://mpcb.gov.in/en/waste-management/biomedical-waste

## C24 — Submission reconciliation
- Basis: Design control / regulator integration
- Control: Draft/export only L0; live interfaces require documented authorised access; store acknowledgements
- Gate: G07
- Acceptance T-C24: Export does not mark report submitted; only verified receipt changes state
- Source: https://kspcb.karnataka.gov.in/

## C25 — Capacity separation and readiness gate
- Basis: Site-specific / expansion conditions
- Control: Existing vs proposed equipment and limits; safe operational transition
- Gate: G02
- Acceptance T-C25: Proposed capacity excluded from authorised capacity until approval verified
- Source: https://parivesh.nic.in/

## C26 — Compliance dashboard status semantics
- Basis: Design control / reporting quality
- Control: Verified, due, overdue, exception, unknown, not applicable; scoped rule versions
- Gate: G04
- Acceptance T-C26: Missing evidence displayed unknown, never green; N/A needs justification
- Source: https://mpcb.gov.in/en/waste-management/biomedical-waste

## G01 implementation traceability (candidate, pending new CI)
- C01: `apps/api/src/server.ts` permit draft/review and selected scope check, `packages/domain/index.ts`; `tests/g01-compliance.mjs` verifies reviewed content required, separate scope and no production authorisation. Exact site-specific applicability still unverified.
- C17: `packages/database/prisma/migrations/202612180001_compliance_foundation/migration.sql` immutable payload/review/hold and rule version guards; `apps/api/src/server.ts` server digest, content audit, correction and hold. Integration tests verify original retained, deletion/update denied, cross-tenant correction rejected. Real evidence upload/storage and approved retention/hold-release process deferred.
- C22: app membership scope, company/site scoped relation, synthetic user creation and role-aware UI; `tests/g01-compliance.mjs` and `tests/e2e/g01.spec.ts`. Baseline REST smoke passed 0f42a8f; new scenarios pending. Database RLS, runtime role isolation and security acceptance still pending.

## Observed G01 demo test evidence — 50339516814
Code c88fcbc, CI success. C01: selected demo scope/evidence review and existing vs expansion checks passed. C17: corrections preserved originals, SQL mutation rejected, legal hold recorded and cross-tenant correction denied. C22: scoped REST, membership isolation, audit and outbox scenarios passed; browser role filtering passed. MCP and full security checks belong to later verification; backup/restore and production-specific applicability are not proven. Do not interpret this as full legal compliance. Run: https://github.com/kunal1274/ssjns-nexus-enviro-bos/actions/runs/50339516814.

## G02 candidate traceability (CI pending)
- C02: ProjectCondition kind/scope and matching permit/evidence validation in apps/api/src/projects.ts; ToR-only distinct state in packages/domain/project.ts. tests/g02-project.mjs attempts ToR link/review as EC (denied).
- C03: readiness register validity, expiry/due flags, site scope; tests/g02-project.mjs expired CTO scenario. 30-day alert is illustrative and configurable in future.
- C04/C25: immutable CapacityChange with linked BMW modification review request; actual authorised capacity remains null and productionAuthorised false; existing permitted scope unchanged. tests/g02-project.mjs verifies new request, scope isolation, unknown actual capacity.
- Project ledger: tests/domain.test.ts exact paise arithmetic; tests/g02-project.mjs budget versioning, separate approval, cost/PO linkage, audit/outbox, idempotency, cross-tenant and wrong-site access; tests/e2e/g02.spec.ts browser project schedule and readiness.

## G02 observed demo test evidence
Run 50344456724 green at 66bd1d9acba2d5ccfd2e584408b94878d4d05c56. C02/C03/C04/C25 demo scenarios passed in tests/g02-project.mjs; G01 regression, eight unit tests, full typecheck/build and both Playwright scenarios passed. Legal applicability and actual site authorisations remain unknown. See docs/G02_GATE_REPORT.md.

## G03 candidate traceability
- C05/C09: demo taxonomy/method, scope/label/worker/evidence guards, opaque test reference and treatment record, no physical actuation. C06: scoped unique barcode, immutable custody events and idempotency. C07: scope/service zone match, label evidence, simulated/unknown GPS. C08: generation timestamp, illustrative age flag, independent evidence-backed exception. C13: recipient evidence and validity, residual balance/acknowledgement. C14: restricted status-only worker readiness. C15: synthetic notification indicator/timer and evidence-backed closure. C18: scheduled/missed visit case, daily working register. C19: inspection/notice and CAPA/reviewer closure. C21: exact kg mass balance, retained receipt variance, UTC register category totals.
- Implementation packages/database/prisma/migrations/202612180003_operations, packages/domain/operations.ts, apps/api/src/operations.ts, apps/web/src/operations.tsx. Test suites tests/domain.test.ts, tests/g03-operations.mjs, tests/e2e/g03.spec.ts. Local 10 domain tests passed. Full CI and customer/local acceptance pending; actual applicability, legal authorisation and production security unknown.

## G03 observed demo test evidence
Run 50349866792 green at b586623fff166915f23d8d9a4dabed8838d15baf; G03 integration tested C05/C06/C07/C08/C09/C13/C14/C15/C18/C19/C21 synthetic control scenarios, exact mass balance, role/scope and event mutation denial. Ten unit tests and all three browser scenarios passed. See docs/G03_GATE_REPORT.md. Legal applicability, actual regulatory submissions, full production safety and customer acceptance remain unproven.

## G03 admin enhancement (C22, C06)
C22: scoped export, platform-only restore, empty target, archive shape/hash and migration manifest, audit events; apps/api/src/admin-backup.ts, scripts/backup-db.{sh,ps1}, scripts/restore-db.{sh,ps1}, tests/g03-admin.mjs. C06: browser-generated synthetic Code 128 labels and image decoding, server-side unique scoped barcode remains authoritative; apps/web/src/barcode.tsx, tests/e2e/admin.spec.ts. CI and manual hardware/production validation pending; no regulatory certification.

G03 admin verification: run 50358271233 green on f88d32c1481ebf0f30b0a92193e9220a29837461; C22 tenant/full restore isolation, credential redaction, checksum/RBAC/replay protection and native script refusal passed; C06 barcode PNG generated and decoded in browser. Five browser scenarios pass. Manual deployment/physical scanning and regulatory acceptance pending.


## G04 candidate (C16/C26/C22)
C16: persisted UTC yearly operational working paper, source IDs, opening/closing weight reconciliation and missing-data review guard, independent synthetic dataset review, not submitted. Actual Form IV fields/monitoring/site applicability remain unvalidated (partial C16).
C26: evidence-aware calendar, separate UNKNOWN/DUE/OVERDUE/EXCEPTION/VERIFIED; no unsupported N/A declaration (reason required, UI disabled pending actual applicability). C22 scoped invoice/report read/write, idempotency, audited immutable records and G04 recovery manifest. Files: packages/domain/commercial.ts, apps/api/src/commercial.ts, migration 202612190001_commercial_reporting, apps/web/src/commercial.tsx, tests/g04-commercial.mjs and tests/e2e/g04.spec.ts. Local 13/13 domain tests; full CI pending.

G04 CI observed on d0768d525bc364ba1989f6f1990454d7b1fe2f62: run 50365487453 success. C16 synthetic dataset reconciliation and missing coverage review block passed; C16 regulatory form/actual completeness remains partial. C26 unknown/exception/overdue semantics checked; verified-like states internal demo only, N/A editor withheld pending applicability review. C22 G04 scope, append-only writes, payment guard, duplicate prevention, tenant/full and native recovery and existing G01–G03 controls green. Seven Playwright scenarios including report export not submitted and no stale review metadata. See docs/G04_GATE_REPORT.md.


## G05 implementation candidate (C22 / C23 / C26)
Authenticated, read-only actual MCP adapter; shared domain calculations, strict input validation and scope enforcement, source IDs, as-of and unknown status, no regulatory certification; no arbitrary query or actuator. ToolExecution metadata is append-only and included in backup manifest. Tests: tests/g05-mcp.mjs and tests/e2e/g05.spec.ts. CI pending; production OAuth/TLS/RLS, independent legal review, and security acceptance remain open.

G05 evidence: workflow run 50369166405 green at code 1187c0b. C22 cross-tenant and site denial, permission-filtered tools and audit immutability passed via actual SDK. C23 no unsupported write/SQL tools, strict arguments, no business mutation, source references and explicit unknown scope passed. C26 unknown compliance calendar and permit scope passed. App and native isolated recovery plus browser journey passed. This is synthetic control verification, not certification.

## G06 candidate C10 / C11 / C12 / C20 / C22 / C23
Synthetic telemetry and calibration evidence, version-tagged demo ranges and exact decimal validation, distinct missing/overdue/stale/incompatible-unit/bad-quality/calibration/exceedance states, descriptive (not statutory) averages; existing/proposed gateway separation. Scoped simulated ingestion, append-only raw history, idempotent event ID, REST/MCP parity, backups. Source: packages/domain/telemetry.ts, packages/database/telemetry-seed.ts, apps/api/src/telemetry.ts, apps/web/src/telemetry.tsx. Tests tests/domain.test.ts, tests/g06-telemetry.mjs, tests/e2e/g06.spec.ts. Local domain pass; integration pending. C10/C11/C12/C20 production-specific limits, actual lab results, calibration procedures and hardware connectivity remain unvalidated.

G06 evidence: workflow run 50374427872 green at 3c015e1. T-C10 synthetic range exceedance, stale and missing data distinctly verified; T-C11 missing sample/incompatible unit never accepted as within range; T-C12 overdue sample and expired calibration separately flagged; T-C20 invalid calibration yields unreliable assessment. C22 scoped reads/writes and replay protection, recovery; C23 actual MCP read-only adapter and REST parity passed. G06 guided browser scenario and earlier scenarios green. No actual measurements, physical equipment operation or legal certification.

## G07 release assurance candidate
C22: active single-process session registry, logout/replay denial, active-user/credential and role re-check; full API local host/origin, no-store/error trace, confirmed original foundation immutable audit and scoped audit/outbox FKs; schema metadata aligned; non-root Compose API/web; archive authorization before large restore parse. C23/C24: no actuator/submission route and read-only MCP retained. Tests tests/g07-security.mjs, tests/e2e/g01.spec.ts, prior G01–G06 regressions. See docs/G07_CONTROL_MATRIX.md for all 26 control statuses, actual production gaps and evidence. CI pending; no real compliance certification.

G07 evidence: workflow run 50378343862 green at 7115aa6. C22 current credential/role and session rejection, Host/Origin, scope, existing DB audit protections/constraints, backup denial and isolated recovery passed. C23/C24 unchanged read-only MCP and no actuation/submission route. 15 domain tests, 9 browser scenarios and independent non-root Linux Compose passed. Final dependency audit 4 high linked Prisma advisories (production blocker); local Mac acceptance and regulatory/legal/customer validation not performed. See docs/G07_GATE_REPORT.md.


## G08A enhancements — candidate / planned
- C06/C07/C24: External barcode sync status in control tower is NOT_CONNECTED, not government acknowledgement. Planned G08A.3 scoped mock adapter, retry/dead-letter, evidence and independently verified live API access. Acceptance: distinct stage event counters, no real contact, no duplicate/replayed acknowledgement claims.
- C01/C02/C03/C04/C25: G08A.1 expansion view reuses project detail and readiness; actual authorised capacity is unknown. Tests in tests/e2e/g01.spec.ts. No change to original permit controls.
- C21/C26: G08A.1 read-only period stage totals in apps/api/src/operations.ts; quantities distinct from cohort closing balances. Explicit unknown data and source times in apps/web/src/control-tower.tsx. Tests in tests/e2e/g01.spec.ts and admin.spec.ts. Results pending CI.
- C05/C09/C13/C21: Planned G08A.5 measured batch inputs, output lots, category/subcategory route policy, material disposition; verify permit and applicable rule before real use.
- C22/C23: Planned offline shift/device identity, OCR evidence confirmation and read-only AI, security and recovery checks. See docs/G08A_CBWTF_ENHANCEMENTS.md.
