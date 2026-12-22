# G08 — Customer evaluation runbook (L0 synthetic demo)

**Status: evaluation materials prepared, customer/local rehearsal pending.** Runtime remains the verified G07 code (`7115aa6d527c23c495803877b2b8b87ad4febbc8`, [CI 50378343862](https://github.com/kunal1274/ssjns-nexus-enviro-bos/actions/runs/50378343862)). G08 is a documentation-only branch: no new runtime, dependency or migration changes; current demo and Admin installation commands intentionally refer to G07. Do not publish customer proposals, sensitive documents, credentials, dumps or screenshots containing real data to this public repository. Customer delivery package is private.

## 0. Day-before rehearsal
- Use a trusted local Mac/Windows/Linux machine and synthetic data only. From repository root verify `git status`, branch and commit. Preserve existing environment and take trusted native dump (`bash scripts/backup-db.sh` or PowerShell equivalent). Review docs/ON_PREMISE_ADMIN.md.
- Use verified G07 branch: `docker compose up -d --build`, `docker compose ps -a`, `curl -f http://localhost:3001/health`, visit http://localhost:5173. Keep localhost binding. Do not share ports on the Internet. Do not run production mode.
- For an untouched separate demo: stop original Compose stack first, then `docker compose -p enviro_clean_demo up -d --build` with existing private .env. It creates a separate project/volume; stop it before restarting original. Never delete existing volumes. Do not start demo seed against recovered business data.
- Use maker, reviewer and tenant admin synthetic accounts from G07 guide. Keep password private; sign in out of screen-sharing view. 15-minute sessions; sign out/re-authenticate between scenarios as needed. Only enable deployment-admin for separately rehearsed isolated restore with a trusted archive and an empty recovery DB. Disable it afterward. Browser demo only shows tenant backup/download/validation unless intentional recovery exercise approved.
- Rehearse all four business windows, inspect persisted records first. Test label PNG generation and local image decode. Fixture age/history naturally changes; preserve records, inspect already-completed cases or create a unique barcode; do not reset source DB. Verify display resolution and browser zoom with presentation sharing.
- Capture local fallback screenshots after rehearsal with a date and DEMO label; hide credentials/tokens/download contents. No screenshots are supplied or claimed here. If local host fails, use the evaluation deck and pre-captured fallback only, clearly label recorded material. Never imply an unobserved action succeeded.

## 1. Meeting: 45 minutes

| Time | Audience and focus | Exact in-app route / demonstration |
|---|---|---|
| 00–05 | Sponsor: project and operational priorities | Opening presentation. Confirm existing operations vs proposed expansion; do not assert regulatory clearance, real capacity, actual costs, ROI or pain areas. |
| 05–13 | Project/Finance: plan to commitment | User Journeys > From planning to cost control > DEMO-EXP. Summary: budget, actual, open commitment, available; PO & actuals: DEMO-PO-001; Readiness: proposed vs authorised. Initial synthetic ₹4 crore, ₹20 lakh actual, ₹30 lakh open commitment, ₹3.5 crore available, subject to prior edits. Do not represent software price or client CAPEX. |
| 13–23 | Operations: custody and variance | User Journeys > Barcode to residual dispatch. Customers & contracts: DEMO-CONTRACT-01. Barcode trace: DEMO-COMPLETE-001 reference, DEMO-ROUTINE-001 10 kg. Show local label generation/download/image decode using Collections & trips; verify receipt/history. If new action safe, create a fresh label and use guide on a suitable fixture. Resolve exceptions and CAPA: DEMO-VARIANCE-001 12 kg vs 11.5 kg, -0.5 kg. Independent reviewer only; do not alter original weights. |
| 23–31 | EHS/Finance: evidence and reporting | User Journeys > Compliance calendar and annual reporting. Unknown/Exception; Annual working paper: reconcile prior year with coverage evidence; no submission. Monitoring & IoT > inspect missing/overdue/stale, choose a point and record an explicitly simulated event; wrong unit or expired calibration remains unreliable. Optional Contract to draft invoice and demo receipt: previous calendar year June, DEMO-G04-KG, 8 kg × ₹25 = ₹200; existing allocation prevents duplication. Draft only, no statutory invoice or bank transfer. |
| 31–37 | IT/decision maker: trustworthy data | User Journeys > Ask trusted business data. AI & MCP > Connect & discover tools > get project budget summary > choose DEMO-EXP > Run selected tool. Show source IDs, execution ID, response vs REST display. Optional trace waste barcode and monitoring summary. 13 read tools including discovery, actual SDK, permission filtered; no external LLM connected. |
| 37–40 | IT: on-premise portability | Sign in as synthetic tenant admin. Administration > Backup & recovery: tenant download, checksum validation; Install & run, Docker commands, Recovery scripts (copy, not remote shell). Explain full export and restore only under enabled deployment admin into an empty isolated recovery DB. No real data or archive shown externally. |
| 40–45 | Sponsor: decision and follow-up | Capture highest priority, sponsor, process owners, existing systems, sample documents, pilot scope, target date, and budget range. Agree workshop and follow-up date. No fixed fee/date until discovery. |

## 2. Three scenario acceptance checks (manual, record results)
| Scenario | Must see | Record / result |
|---|---|---|
| Expansion | Persisted project totals agree with source records; committed/actual not double counted; unknown legal authorisation not shown as approved. | Screenshot/date, project ID, trace if available; PASS/FAIL/NOT RUN |
| Barcode and exception | Real local PNG decode, linked custody trail, duplicate guard, receipt variance -0.5 kg retained, independent review history; no physical actuation. | Barcode, review/event IDs; PASS/FAIL/NOT RUN |
| Compliance and reporting | Missing/unreliable telemetry distinct from valid synthetic reading; annual report blocker when evidence absent; source and reviewer fields visible. | Point, sample/event and report IDs; PASS/FAIL/NOT RUN |
| Integration/admin | Scoped actual MCP result same as UI; denied permissions stay denied; tenant archive validates and admin guide clear. Optional native/empty recovery in separate environment. | MCP execution ID, archive checksum kept privately; PASS/FAIL/NOT RUN |

## 3. Pilot scoping decisions
- Confirm legal entity, authorised site(s), establishment and proposed expansion separately, permits and EHS obligations. Local expert validates applicability, limits and official report formats.
- Confirm priority: capital project, custody, compliance/reporting, or a bounded combination. Ask for baseline measures (e.g., time to retrieve trace/evidence, records with discrepancies, report prep hours) and agree measurement period/target with client. No guaranteed benefit.
- Ask procurement/vendor workflows, existing accounting/ERP/customer master, interface ownership, barcode vendor/format, GPS/weight bridge and device data contracts, reporting samples, access roles, data migration/residency, recovery objectives and hosting/security.
- Recommend discovery and a one-site isolated pilot with a sponsor, written acceptance criteria, training, controlled change management and implementation estimate. Delivery sequence: fit-gap and architecture > configuration/interfaces > testing and data migration rehearsal > UAT/RBAC/recovery > independent production gate > rollout/support.
- No production gate until dependency remediation (four high linked Prisma advisory findings in G07 scan), secure production deployment/TLS, durable auth and least-privilege DB access, statutory/client EHS review, secure backups and tested recovery, performance/load/security validation and signed UAT. Real device hardware/LLM and ERP integrations are additional scoped work.

## 4. Follow-up record (private, do not commit customer responses)
Meeting date; people/roles; priority; current process and system; issue and evidence; agreed target; in/out of scope; owner; due date; next meeting; commercial estimate approval. Keep customer NDA and any data off public GitHub.

G08 preparation complete once generic runbook and private deck/proposal delivered. Customer demo, local acceptance, quotation and production gate remain **NOT RUN / NOT AGREED**. No changes to main, no deployment, no customer communications sent.
