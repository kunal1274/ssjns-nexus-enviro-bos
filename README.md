# Nexus Enviro BOS — G07 release assurance candidate
Ratxen | Ayush Envirotech synthetic sales demonstration | **Not production ready**.

The G00 plan, G01 foundation, G02 project controls and G03 operations/journeys are documented in `docs/` and `PROJECT_STATE.md`. G04 extends G03 administration with draft billing, simulated receivables and compliance working papers without merging main. See docs/G04_GATE_REPORT.md and docs/G04_ARCHITECTURE_CONTINUITY.md. G05 introduces a live local MCP tool explorer, scoped execution audit and an additional guided journey. See [G05 MCP guide](docs/G05_MCP.md). G06 extends MCP and REST with a simulator-only monitoring workspace and telemetry history. See [G06 simulation guide](docs/G06_TELEMETRY.md). G07 adds revocable demo sessions, local transport and audit hardening, non-root container validation and the [26-control matrix](docs/G07_CONTROL_MATRIX.md). All permits, customer and operational records are synthetic; no legal authorisation or production activation.

## Run locally
See [On-premise administration and installation](docs/ON_PREMISE_ADMIN.md) for Windows, macOS and Ubuntu.
From repository root, configure private .env using .env.example, then:
```bash
docker compose up -d --build
docker compose ps -a
docker compose logs --tail=80 api
curl -f http://localhost:3001/health
```
Open http://localhost:5173. Login `admin@ayush-demo.invalid` with configured DEMO_PASSWORD for Administration; maker/reviewer are separate roles. Keep loopback ports private.

Administration offers a tenant/full application backup, upload validation, isolated recovery-only restore under the optional deployment role, and copyable build/Docker/recovery instructions. Native pg_dump/pg_restore scripts are in scripts/. Never use Docker volume deletion on business records. Full backup and credentials must be stored securely outside Git.

## Verification
From root on Node 22+: npm ci, npm run db:generate, npm test, npm run typecheck, npm run build. CI also applies migrations, repeat seeds, runs scoped REST and browser integration checks. See docs/G07_GATE_REPORT.md and PROJECT_STATE.md for actual development verification evidence. Deployment/hardening/customer acceptance are not completed.
