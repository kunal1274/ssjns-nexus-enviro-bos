# G05 — Real read-only MCP foundation
**Development candidate, synthetic data only.** Feature branch `feature/g05-ai-mcp` extends the verified G04 baseline. PostgreSQL, Express, React and Node remain the same modular architecture. MCP is an adapter to existing shared business/read services, not a parallel ERP or a replacement for REST.

## Demonstrate locally
1. Take a native backup on your existing branch, check a clean working tree, fetch and switch to this branch. Never delete the database volume.
2. From repository root run `docker compose up -d --build`. Verify API health and sign in at localhost:5173 as a synthetic maker using the private demo password.
3. Open **AI & MCP** → **Connect & discover tools**. Choose a tool and scoped record, then **Run selected tool**. Inspect the source references and execution ID. The workspace uses MCP JSON-RPC initialization, listing and calling over Streamable HTTP, not hard-coded response data.
4. Alternatively open User Journeys → Ask trusted business data for the guided steps and compare results to the existing Project or Waste Operations screens.
5. Optional developer SDK client, from root: `npm install`, then `node --env-file=.env scripts/mcp-demo.mjs`. Docker API must already be up. The script obtains a short-lived bearer token using a local synthetic account and does not print the token.

## Tool contracts
All arguments are strictly validated. Scope comes from current authenticated membership, never from caller-supplied tenant identity. Site arguments must match the route. Authorized listings vary with role.
| Tool | Scope permission |
|---|---|
| list_accessible_records | mcp:use; each record type has its own domain permission |
| get_project_budget_summary | project:read |
| list_delayed_milestones | project:read |
| trace_waste_barcode | ops:read |
| get_daily_waste_summary | ops:read |
| list_weight_discrepancies | ops:read |
| get_customer_outstanding | finance:read |
| get_compliance_calendar | report:read |
| list_compliance_exceptions | report:read |
| get_permit_scope | permit:read |
| get_incident_status | safety:read |

## Security
- MCP enabled explicitly in host .env example, defaults true for local Docker demonstration; set MCP_DEMO_ENABLED=false and recreate API to disable.
- HTTP endpoint `/api/v1/sites/{siteId}/mcp` on loopback-mapped API port 3001; login bearer token is 15 minutes. Each request rechecks membership. Explicit Host/Origin allowlist, limited JSON request size and request rate, stateless JSON transport.
- Real MCP SDK, no arbitrary SQL, shell, devices, external HTTP or business mutation tools. No model or external LLM connected. No model costs or data sent to an external provider. Audit metadata append-only; execution and business audit events recorded together; result delivery fails closed if audit transaction fails. No arguments, tokens, arbitrary outputs or evidence contents stored in tool audit. All data must be treated as untrusted, not prompt instructions.
- Source IDs, as-of, schema version, synthetic-only status and unknown flags returned. Legal applicability and actual authorised capacity are never certified. A recorded permit review is not regulator approval.
- G06 adds monitoring and equipment status after simulated data exists; these tools are not advertised yet. No physical actuator control.
- MVP limits: local-only, bounded result size, discovery capped per record type, UTC daily records. Full workload optimization/pagination, external identity/OAuth, TLS, transport and deployment hardening, DB RLS, rate limiting across replicas, SDK upgrade/compatibility review, secret management, vulnerability assessment and independent acceptance remain future work. An agent adapter can be added later without changing business logic; this does not guarantee zero schema evolution.
- Recovery snapshot schema must match migration manifest. ToolExecution is included in tenant/full archives and native backup. Pre-G05 archives need matching recovery schema; native backup before branch upgrade.
