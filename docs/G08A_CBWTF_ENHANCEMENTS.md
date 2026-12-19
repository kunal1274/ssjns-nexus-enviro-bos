# G08A — CBWTF vertical: product enhancement and pilot readiness
19 December 2026 · scoped synthetic evaluation · not regulatory certification

## Decision
Keep G00 PERN + REST/MCP architecture: one PostgreSQL database, modular Express services, React/Vite, Prisma, exact decimals, scoped identities, versioned evidence and transactional outbox. No customer-specific commercial data or actual HCFs in the repository. Extend a reusable CBWTF vertical rather than rewrite. MVP remains local synthetic; G07 security/production blockers remain. New role names describe demo personas, not new privileges.

## Gate sequencing and acceptance
| Gate | Scope | Acceptance / boundary |
|---|---|---|
| G08A.1 | Dual-view control tower; permission-aware owner, plant supervisor, EHS and IT guides | Scoped 7/30 UTC-day operating totals; selected existing project, budget/actual/open commitments, milestones and conditions; explicit NOT_CONNECTED regulatory card; no fake acknowledgements; 11 guide definitions (visible set depends on permissions); existing regression. No migration, no device or network connector. |
| G08A.2 | Isolated 30-day reproducible synthetic operating dataset | 50 fictional HCFs, 5 synthetic vehicles/driver assignments (not claimed client fleet), target 1,500 collection records, category-specific outputs, historical billing candidates and 15 clearly labelled exception scenarios. Use separate optional demo tenant; preserve baseline test fixtures, scoped users, seed idempotency, immutable events. Measure snapshot size and recovery; prefer native backup for larger datasets. Scale/load profile of 1,000+ HCF/50+ fleet separately; no performance promise yet. |
| G08A.3 | Driver/gate responsive workbench, offline-first and regulatory sync | Vehicle/shift/driver assignment effective timestamps; no conflicting handover; offline operation IDs, local queue, replay/idempotency, duplicate/conflict review, original event vs server receipt times, device revocation. Local/mock provider only: collect/receive/dispose source events -> scoped outbox -> normalized external event -> SIMULATED ACK / RETRY / DEAD LETTER; separate pending/failed/acknowledged stages, immutable attempt/receipt history, audited replay. Never automatically contact government; official endpoint/schema, auth, consent and sandbox sign-off required. Demo OCR: clean synthetic scale display only, retain original image/hash, extracted number/unit/confidence, manual confirmation/correction; no assertion of tamper proof or GPS proof. BLE real device and native Android/offline verification in pilot. |
| G08A.4 | Collection & Reconciliation Exception Intelligence | Rolling baseline based on comparable days, contract/service schedule, seasonality, minimum history and explainable reasons; missed pickup/duplicate/variance/unknown timestamp; triage owner, review and closure evidence. Bed-count discrepancy is an investigation lead, not evidence of unregistered beds or theft. |
| G08A.5 | Equipment batch ledger and material yield | Rule-version/category/subcategory/permit/equipment routing; approved procedure and measured actuals; track untreated inventory, batch inputs, measured outputs including ash, recyclable plastic, sharps/glass, ETP sludge as applicable, conversion/loss/variance, stock lots and authorized downstream transfers. Characterization and recipient permit evidence required; do not presume all ash is hazardous, all yellow is incinerated or any output saleable. Record energy/fuel and labor cost on actual units. Simulation only; no machine commands. |
| G08A.6 | Commercial and operational reporting | Contract version/effective dates, HCF authorization and stated bed count, bed-day and fixed non-bedded rates, weight allowance, overage, min pickup and capped slab, period boundaries, tax classification/version, duplicate allocations, credit/reversal workflow and draft approvals. No hard-coded statutory rate, no tax invoices or ledger postings; require confirmed applicable rates and contract evidence. Monthly operational summaries separate from official annual Form IV working paper. |
| G08A.7 | AI-assisted scoped Q&A and segregation PoC | Read-only tools grounded in service results; evidence/reference and uncertainty; use clean synthetic photos only, AI suggestion confirmed by person; no actual waste handling or automatic certification; no unrestricted SQL, regulator or equipment writes. |
| G08B | Rehearsal and regression | Guided owner/plant/EHS/finance/IT journeys, exact fixture evidence, manual demo acceptance, API/DB/backup and negative security tests, browser at desktop/mobile widths. |
| G09/G10 | Customer discovery then pilot | Confirm actual process, interface vendor and permit applicability, contractual billing, onsite hardware/device, user matrix, segregation SOP, hosting/security, production controls and authorized pilot agreement. |

## G08A.2 scenario catalogue (planned, fictional, not a claim about any actual client)
| ID | Scenario | What the demo should prove |
|---|---|---|
| EX01 | Scheduled HCF pickup missed | Due service remains open and accountable. |
| EX02 | Rural driver records while offline | Original capture time retained; replay never duplicates waste. |
| EX03 | Vehicle shift handover | Driver A and B have nonoverlapping assignments; history stays linked to each event. |
| EX04 | Duplicate barcode from retry | Idempotent event or flagged identifier conflict, no duplicate quantity. |
| EX05 | Collection to gate shortfall | Recorded variance with independent review; no overwriting either weight. |
| EX06 | Unknown generation timestamp | Unknown, not falsely within time limit. |
| EX07 | Applicable aging exception | Versioned applicable rule, notification and safeguard evidence; no universal legal threshold. |
| EX08 | Simulated integration timeout | Pending/retry, no acknowledgement claim. |
| EX09 | Simulated validation rejection | Dead letter, reason, approved corrected replay with audit. |
| EX10 | Low confidence synthetic scale OCR | Human confirms actual number and unit, correction preserves original. |
| EX11 | Claimed 30 beds, unusually high waste output | Comparison against baseline and contract, evidence request; no inferred factual bed count or accusation. |
| EX12 | Bedded allowance exceeded | Only eligible received weight and effective contract used in draft. |
| EX13 | Output yield variance | Actual outputs and transformation/loss kept separate, no artificial balancing. |
| EX14 | Recycler/TSDF authorization expires | Normal downstream release blocked until valid evidence, no assumed revenue. |
| EX15 | Expansion CTE pending, equipment delivery delayed | Capex and critical conditions visible; existing operation not automatically changed. |

## Architecture and discovery additions
- Reuse transactional outbox; regulator adapter is a separate transport with versioned mapping and explicit test/live mode; per event idempotency, backoff, dead letter and acknowledgement mapping. No live credentials or endpoints before customer-approved documentation. Sync metrics count events, not bags unless all required stages are actually acknowledged.
- Data boundaries: HCF authorization/contract effective versions; fleet and shift assignments; source/device/event IDs; batch input/outcome and separate residue lots; draft rates/tax versions; new optional demo fixture IDs. Changes require scoped FKs, backup/restore inclusion, migration tests and API/MCP permission mapping. No direct PLC control.
- Pilot discovery: actual barcode/GPS supplier, interface and consent; HCF categories/contracts and rates; fleet/shift schedule and network coverage; shared-device enrollment/revocation and remote wipe; scale display readability/calibration; approved category routing, lab characterization, waste manifests and recipient authorization; permit/conditions and capex schedule; customer portal/CRM, maintenance, tenders and finance integration priorities.
- Pilot backlog: portal/service desk, asset maintenance and downtime, stock/spares, lab/OCEMS adapters, payment reconciliation/accounting, tender-to-contract and ERP/HRMS interfaces. Prioritize by customer discovery, not indiscriminate MVP scope.
- Production security: reconcile existing Prisma advisory chain, retention, protected media, actual backup RPO/RTO, staff/data access, authenticated integration service and independent compliance specialist. No new real client data until approval.

## Regulatory evidence boundary
CPCB centralized barcode procurement requirements support centralized tracking/API integration; they do not establish today's exact operator endpoint, credentials, acknowledgement SLA or approved vendor in a specific state. Obtain applicable authority/customer confirmation. CPCB CBWTF guidance describes multiple authorized treatment/disposal paths including conditional hazardous ash routing. Do not implement simplistic one-color-to-one-machine legal rules. KSPCB applicability and actual permit evidence are to be confirmed.
- CPCB central barcode system procurement specification: https://cpcb.nic.in/openpdffile.php?id=VGVuZGVyRmlsZXMvNzUxXzE2NjExNjc5ODNfUHJlLUJpZC1NT00tUmV2aXNlZC1UZW5kZXItRG9jLTIyMDgyMDIyLnBkZg%3D%3D
- CPCB CBWTF guidelines (disposal options, Table 2): https://cpcb.nic.in/openpdffile.php?id=TGF0ZXN0RmlsZS80NDBfMTc0NDgwMDgzMl9tZWRpYXBob3RvMTA1MjUucGRm
- KSPCB actual approvals and site conditions: https://kspcb.karnataka.gov.in/
- Tax/rates: ask customer finance to validate actual supply classification, current CBWTF notifications and effective date; do not assume generic 18% or universal 5%.

## G08A.1 candidate implementation and test plan
- GET /api/v1/sites/:siteId/operations/control-tower?days=7|30 (default 30). Requires ops:read, verified current scope. Repeatable-read transaction; parameterized scoped receipt mismatch query. Exact recorded quantities with three decimal places; per-stage timestamp, not cohort; site-wide customer/vehicle reference/overdue scheduled pickup counts; null regulator counters with NOT_CONNECTED.
- Existing project detail, receivables and calendar services are reused without privilege widening; independent source stamps (not an atomic cross-module snapshot). Selected scope only. Navigation opens real workbenches; detailed source IDs are available there, not all included in summary. New aggregate not yet registered as MCP tool.
- Existing journey anchors plus new tower/admin anchors. All steps in a visible guide require their existing read permissions; maker/reviewer action instructions still require actual role and independent review.
- Tests: extend existing G01/admin Playwright cases to avoid exceeding login limiter: source total parity, invalid range, unauthorized site, empty second-site isolation, explicit sync status, project snapshot, permission-aware guides and highlighting.
- No migration, dependency update, user permission changes or new data in A.1. Rollback = revert feature commit or return to previous reviewed branch and recreate API/web without changing DB volume; backup first. G08A.2 through .7 remain planned. CI and local/customer acceptance pending.

## G08A.1 development verification — passed (19 December 2026)
Tested code `de3d6d7290a2ea2cc3eb14427fb4af29b836cb6c`; Actions [50443770427](https://github.com/kunal1274/ssjns-nexus-enviro-bos/actions/runs/50443770427), validate and compose-smoke succeeded. Verified pinned npm ci, repository hygiene, Prisma validation/generate/migrate/repeated seed, 15 domain tests, TypeScript checks, frontend build, G01–G07 REST/MCP/security, tenant/full logical recovery and native Linux backup/isolated recovery, nine Playwright tests (including new scoped control tower and owner/IT guide assertions), non-root local Compose startup. No new migration or dependency. Separate lint command not configured; tracked-file hygiene and typecheck ran. Four high Prisma-related advisories and zero critical remain; production launch blocked. No Mac local/customer acceptance, visual multi-device inspection or actual regulator integration tested. New 30-day fixture data and remaining enhancements intentionally pending G08A.2 onward. No merge.
