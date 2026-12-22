# G04 decision record — MVP to enterprise product (19 December 2026)

User accepted G03 demo limitations and confirmed that Nexus Enviro BOS should evolve into a full product on the planned architecture. This is an evolutionary commitment, not a guarantee of zero future architectural change. Keep TypeScript PERN modular monolith, PostgreSQL and Prisma, Zod REST v1, React/Vite, scoped service boundaries and atomic audit/outbox. Adopt additive, reviewed migrations and preserve historic records. Every module must extend the recovery table manifest and regression tests. New modules cannot bypass tenant/site authorization.

## Current foundation and future evolution
| Foundation now | Extension without rebuild | Production acceptance work |
|--|--|--|
| PostgreSQL shared schema with compound tenant/site keys | Add bounded contexts, migrations, indexes and read projections | RLS defense-in-depth, load tests, retention, DR, partitioning if justified |
| REST v1 and application services | MCP adapters call scoped read services, versioned contracts/plugin SDK | Production auth/OIDC, token lifecycle, service identities, API gateway/rate limits |
| Audit/outbox in business transaction | Workers, events, integrations, webhooks and idempotent consumers | Durable delivery/retries, monitoring, reconciliation, DLQ |
| Scoped seeded users and roles | Configurable permission catalogs, finance/EHS segregation, license and partner extensions | Real identity lifecycle, SoD, secrets, security audits |
| Web workspace and guided journeys | New React module and routes, customer configuration, localization | Accessibility review, performance, responsive/mobile/offline, UAT |
| Deployment-local backup and restore | Native backup automation, tenant recovery and monitored infrastructure | Encryption, tested cross-host restore, RPO/RTO, immutable/offsite copies, cutover and hardened images |
| Simulated label and device data | Edge gateways via documented adapters, REST/MCP, external ERP integrations | Approved OEM/regulatory formats, real hardware, calibration and authorization (no AI control) |
| Demo commercial subledger | Customer-approved rates, taxes, credit notes/reversals, payments, GL integration | Discovery and accounting/tax validation; migrations and policy decisions |
| Annual operational working paper | Field mapping, report editions/rules, approved monitoring and actual submissions | EHS/legal expert validation, regulator acknowledgement, completeness checks |

No production use or legal certification. Preserve branch baselines, never require a rewrite solely to incorporate planned domains. If scale, data residency, safety requirements or discovery reveal a major design change, record an ADR and obtain review before implementation. In particular the MVP seed resets sample passwords; replace with real onboarding and deploy compiled, hardened API before production.
