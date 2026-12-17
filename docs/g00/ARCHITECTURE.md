# Architecture
ADR-001: PERN + TypeScript modular monolith; React/Vite, Express, PostgreSQL, Prisma, Zod; separate MCP adapter, device simulator and optional worker. Docker Compose, CI and Playwright. Pin tested versions. Avoid premature microservices.
ADR-002: HTTP REST and MCP invoke the same authenticated application service with actor, tenant, site, role and trace ID. Authorisation checked at service and query boundaries. Never give LLM database credentials or arbitrary SQL.
ADR-003: Persist domain transaction and outbox event atomically. Event consumer uses idempotency key; retry/dead-letter and replay audit. No real external connections by default.
ADR-004: Compliance is an independent bounded context invoked by project activation, waste routing, treatment evidence, disposal and reporting. Approved rules versioned by effective date, jurisdiction, site, permit, equipment, waste stream. Unknown never equals pass. Rules evaluated deterministically; LLM explains only.
ADR-005: Keep existing and proposed equipment/capacity scope separate; do not turn a ToR into clearance. Do not block emergency evidence capture when a permit or rule is missing; block normal business release/activation and open a controlled exception.
ADR-006: Raw device reading retained with unit, source, time, quality, calibration and simulator label; approved measurements and corrections linked without overwriting. Business analytics cannot modify PLC or safety controls.
## Data flow
React/PWA -> REST -> service -> PostgreSQL + outbox. MCP -> same service. Simulator -> authenticated ingestion -> validation -> raw measurement -> rule evaluation -> alert. Real regulator or OEM connectors require documented interface, credential and site approval, reconciliation and UAT.
## Deployment
Local Docker Compose first; isolated demo tenant on approved host, HTTPS, secret injection, least privilege, backup/restore, no public MCP without authorisation. Demo environment contains synthetic data only.
