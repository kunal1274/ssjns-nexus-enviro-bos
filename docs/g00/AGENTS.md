# Instructions to coding agents
1. Inspect repository first. Preserve main, create feature branch, never assume repository state; report commit and working tree. Do not create remote repo without approval.
2. Read G00 documents and workbook. Implement only assigned gate, not all modules. Ask targeted questions when unknown business rules would affect correctness; record assumptions and blockers. Use approved demo fixtures, never fabricate legal limits or regulator credentials.
3. API-first: shared service and domain invariants; REST/MCP call same service; no bypass. Tenant and site isolation from first migration.
4. Treat compliance as versioned evidence-backed controls. Missing is unknown, not compliant; do not destroy evidence; no automatic regulatory submission or equipment commands. Explicit simulation labels.
5. Run typecheck, lint, unit, integration and applicable Playwright tests. Report exact commands, outputs and failed/skipped cases; include migration rollback/backup procedure. Update RTM with file paths and tests only when implemented. Never mark Passed without evidence.
6. Stop at gate boundary, deliver diff summary, assumptions, screenshots if relevant, next risks and unresolved questions. Await review before merging or production deployment.
