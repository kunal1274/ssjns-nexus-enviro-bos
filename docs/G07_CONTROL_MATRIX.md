# G07 — L0 demo controls and requirement traceability

This is a functional coverage matrix for the synthetic demonstration. "Demo verified" refers to observed G01–G07 GitHub runs for the named test scenario, not full legal or operational compliance. G07 regression and dependency scan verified in run 50378343862; see G07_GATE_REPORT.md. Actual site applicability, authorised permits, methods, thresholds, statutory forms, submission/receipt, retention and UAT require EHS/client validation. No statutory control is certified.

| ID | Functional control | L0 capability/status | Evidence | Production / customer gap |
|---|---|---|---|---|
| C01 | Separate existing/expansion permit scope | Demo verified | g01-compliance.mjs, domain.test.ts | Actual EC/consent/BMW scope and permissions |
| C02 | EC/ToR/EIA/hearing | Demo verified ToR distinction and linked checklist | g02-project.mjs | Applicable clearances and documents |
| C03 | CTE/CTO expiry | Demo verified expiry and validity display | g02-project.mjs | Authority-specific renewal calendar |
| C04 | BMW authorisation and changes | Demo verified change request, no activation | g02-project.mjs | Approved modification process and permit applicability |
| C05 | Category treatment compatibility | Demo verified synthetic taxonomy guard | g03-operations.mjs | Validated actual category and OEM processes |
| C06 | Barcode custody | Demo verified scoped duplicate guard, history, PNG and image decode | g03-operations.mjs, e2e/admin.spec.ts | Real label formats, USB/camera/printer field acceptance |
| C07 | Trip GPS and label evidence | Demo verified zone and unknown vs simulated GPS | g03-operations.mjs | Real vehicle tracking integration |
| C08 | Storage ageing and exception | Demo verified synthetic age and review workflow | domain.test.ts, g03-operations.mjs | Applicable actual streams, duration and notifications |
| C09 | Treatment evidence | Demo verified evidence, worker and method gates | g03-operations.mjs | Approved SOP, actual QA and equipment readings |
| C10 | Stack monitoring | Demo verified synthetic threshold/freshness | g06-telemetry.mjs | Actual limits, averaging, monitoring interfaces |
| C11 | ETP / effluent | Partial demo: missing sample and invalid unit distinctly flagged | g06-telemetry.mjs | Actual laboratory samples, method and reviewer lifecycle |
| C12 | Ambient/noise/water | Partial demo: seeded point, overdue sample, calibration | g06-telemetry.mjs | Site schedule and version-management UI |
| C13 | Residue disposal | Demo verified recipient validity and dispatch guard | g03-operations.mjs | Actual downstream authorisation and acknowledgements |
| C14 | Worker status and privacy | Partial demo: role restriction, readiness guard | g03-operations.mjs | Actual training/health lifecycle; no medical details stored |
| C15 | Accident notification | Partial demo: deadline, notification task and reviewed closure | g03-operations.mjs | Actual government receipt and notification process |
| C16 | Annual report | Partial demo: reconciled working paper and review blocker | g04-commercial.mjs, e2e/g04.spec.ts | Official Form IV format and legal field validation |
| C17 | Retention/evidence | Demo verified immutable evidence and independent review / holds | g01-compliance.mjs | Approved retention, signed evidence, legal hold release |
| C18 | Missed collection / daily register | Demo verified overdue visit recording and daily UTC register | g03-operations.mjs | Actual timezone, scheduling and automated escalation |
| C19 | CAPA | Demo verified evidence and independent closure | g03-operations.mjs | Site-specific inspection rules and external notice handling |
| C20 | Calibration | Demo verified expired/missing/invalid synthetic calibration | g06-telemetry.mjs | Actual calibration certificates, test lifecycle |
| C21 | Mass balance | Demo verified historical variance and exact reconciliation | domain.test.ts, g03-operations.mjs | Actual weighbridge calibration and exceptions UAT |
| C22 | Scope and audit | Demo verified authenticated site/tenant RBAC, REST/MCP, recovery | g01-compliance.mjs, g03-admin.mjs, g05-mcp.mjs, g06-telemetry.mjs, g07-security.mjs | DB RLS, separate runtime role, pentest |
| C23 | AI control | Demo verified read-only actual MCP and source/unknown semantics | g05-mcp.mjs, g06-telemetry.mjs | No LLM; external identity and agent evaluation |
| C24 | Export vs submission | Partial demo: report marked NOT_SUBMITTED, no submit route; no actual receipt reconciliation | g04-commercial.mjs, e2e/g04.spec.ts | Authorised regulator endpoint and acknowledgement |
| C25 | Capacity separation | Demo verified proposed capacity not authorised | g02-project.mjs | Actual permit review and operational authorisation |
| C26 | Compliance status semantics | Demo verified missing evidence / unknown vs verified | domain.test.ts, g04-commercial.mjs, g06-telemetry.mjs | Actual applicable obligations, exception workflow |
 
## Commercial/business capabilities outside C01–C26
Project planning, exact budget vs actual/open commitments, contract/customer masters, barcode/collection/receipt/treatment/residual tracking, draft invoices/demo receipts, compliance calendar/annual working paper, seven guided journeys, 13 MCP tools, simulator, tenant/full backup + isolated restore. Verified G07 workflow 50378343862 (all previous regressions passed). Real ERP general ledger, GST invoice, banking, HRMS, statutory posting and actual external connectors are explicitly out of L0 scope.
