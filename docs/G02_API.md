# G02 REST contract (L0)
Base /api/v1/sites/:siteId/projects. Bearer authentication; site/tenant from authenticated membership. All POSTs require unique Idempotency-Key (reuse same key plus identical path/body to replay; conflicting reuse 409). GET requires project:read; POST project:write except approvals require project:approve; no own approval.
- GET /?offset=0 — max 100 projects
- POST / — {code,name,description,proposedCapacity}
- GET /:projectId — project, WBS, budget versions, orders, costs, summary, conditions, capacity changes, readiness, asOf; demo only.
- GET /:projectId/budget-summary — exact INR decimal-string totals
- GET /:projectId/milestones — schedule and progress
- POST /:projectId/work — {code,name,owner,parentId?,startAt,dueAt}
- POST /:projectId/work/:workId/progress — {progress:0..100}
- POST /:projectId/budgets — {lines:[{workId,amount:"100.00"}]}
- POST /:projectId/budgets/:budgetId/approve — {}
- POST /:projectId/orders — {workId,number,vendor,amount}
- POST /:projectId/costs — {workId,orderId?,reference,amount}
- POST /:projectId/conditions — {kind,scope,description,owner,dueAt,permitId?}
- POST /:projectId/conditions/:conditionId/review — {evidenceId,permitId?}
- POST /:projectId/capacity-changes — {equipment,proposedCapacity,reason}
Amounts are positive decimal strings, at most 12 integer digits and two decimals. POST 201; replay 200; validation 400; auth 401/403; scoped missing 404; conflict 409 (error + traceId). Actual authorisation is always null/false. Later MCP read-only tools should reuse these authenticated read services; no direct SQL from AI.

Machine-readable draft: docs/openapi.g02.json; response conformance and production security pending.
