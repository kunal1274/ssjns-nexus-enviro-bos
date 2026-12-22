# REST API — G01 draft contract
Local-only demo. Bearer token required except login and health. Scope is derived from current user membership on every request; tenant is not accepted from the client. All responses use synthetic data. No production activation or regulator submissions.

| Method | Path | Permission / response |
|---|---|---|
| GET | /health | DB readiness |
| POST | /api/v1/auth/login | email/password, 15-minute access token |
| GET | /api/v1/sites | authorised sites |
| GET | /api/v1/sites/{siteId}/permits | permit:read |
| POST | /api/v1/sites/{siteId}/permits | permit:write; draft only |
| POST | /api/v1/sites/{siteId}/permits/{id}/review-demo | permit:review; separate reviewer; synthetic verification only |
| GET | /api/v1/sites/{siteId}/rules | rule:read |
| POST | /api/v1/sites/{siteId}/rules | rule:write; draft only |
| GET | /api/v1/sites/{siteId}/evidence | evidence:read; metadata only |
| GET | /api/v1/sites/{siteId}/audit | audit:read |

Draft permit input: kind (EC, CTE, CTO, BMW, TOR, OTHER), scope (EXISTING, EXPANSION), validFrom and validUntil ISO dates, capacityKgHr number or null, evidenceId. Rule input: code, version positive integer, source, effectiveFrom, body.description. Standard errors: 400 malformed, 401 unauthenticated, 403 denied, 404 scoped record missing, 409 conflict, 500 unexpected. Trace ID in response header. OpenAPI machine-readable specification and request/response conformance tests remain pending.

## G01 extension
Machine-readable draft: `docs/openapi.g01.json`. `GET /api/v1/sites` also returns company ID and scoped permissions. Evidence POST stores synthetic UTF-8 content (16 KiB; no files, real records or external storage), digest and optional correction link; `/evidence/:id/content` verifies digest and audits access; `/review` records independent acceptance/rejection; `/holds` places append-only holds (no release in demo). Permit review requires accepted evidence with matching digest. `POST /permit-scope-check` checks selected demo requirements, never legal eligibility. `/rules/:id/review` records independent approval/rejection, `/rules-effective` selects approved effective versions. `/memberships` lists and creates synthetic accounts scoped to selected site using fixed non-admin roles. Response schemas for several record collections remain deliberately open, to be tightened after acceptance.
