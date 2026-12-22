# Guided journey framework
User Journeys menu → choose an available workflow, or select any step node. The coach opens the real section/subtab, loads selected sample record where possible and identifies a stable data-tour anchor. Use Back, Next step, Locate step or Exit guide. Motion respects reduced-motion preferences. Session storage retains only selected journey/step within the browser tab, including when switching maker/reviewer; no passwords or transaction data stored by the guide.
1. Expansion project: DEMO-EXP → actual/commitment summary → PO → evidence-dependent readiness.
2. Barcode custody: DEMO-CONTRACT-01 → reference closed DEMO-COMPLETE-001 → DEMO-ROUTINE-001 (10 kg) → receipt → synthetic treatment (2 kg residue) → synthetic dispatch → mass balance. If the fixture was already used, inspect it, or create a fresh unique barcode using DEMO-COL-ROUTINE and the same fictional category. Age alert may appear as fixture time passes; independently review before continuing.
3. Exception/CAPA: DEMO-VARIANCE-001 (12 kg collected, 11.5 kg receipt) → independent variance/age review → DEMO-INC-001 → maker notification/CAPA record → reviewer closure → daily register.
4. Contract to draft invoice and demo receipt: DEMO-G04-KG, prior-year June billing fixture, independent review and demo receipt.
5. Compliance calendar and annual reporting: missing evidence blocker, reconciled working paper, independent review, no submission.
6. Ask trusted business data: real MCP discover and query, sources and permission filtering.
7. Monitor simulated plant and environmental signals: synthetic telemetry quality, freshness, calibration and tool parity.

Actions use real scoped REST and/or MCP transactions. Guides do not submit, reset, bypass RBAC or mark tests passed. No actual waste processing, real regulator notification or government authorisation. Manual test record should capture current state, role, action, observed result and evidence/trace IDs. For fresh reruns, create new unique records or use a separate disposable demo DB; never reset the existing volume.
Implementation registry: apps/web/src/journeys.tsx; anchors in projects.tsx and operations.tsx. New G04–G08 journeys can add entries and anchors without rewriting the navigation engine.

## Browser evidence
GitHub Actions run 50349866792 succeeded; tests/e2e/g03.spec.ts tested project menu and highlights, record receipt, guide step navigation, role warning and resumed review after sign-out/sign-in. Tests verify representative path, not every step or device size. Manual acceptance remains required.


## G08A.1 role-oriented additions (candidate)
Eleven guide definitions overall; the library displays only journeys whose screens the current scoped permissions allow. Persona labels are educational, not RBAC assignments. Existing seven journeys retained.
8. Owner control tower: period source metrics → regulator connectivity (not connected) → selected expansion capex → approval readiness.
9. Plant supervisor: stage throughput → recorded variance → daily register.
10. EHS: environmental attention → compliance calendar → simulated monitoring.
11. IT administrator: allowed backup scopes → OS installation commands → isolated recovery procedure.
