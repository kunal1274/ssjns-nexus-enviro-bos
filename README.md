# Nexus Enviro BOS — G01 foundation candidate
Ratxen | Ayush Envirotech sales demonstration | **Not production ready**.
Local branch `feature/g01-foundation` on the approved G00 baseline. No remote repository created. All sample data and permits are synthetic; software approval does not confer regulatory permission. See `docs/g00` for the approved scope, workbook and compliance controls.

## Run locally (requires Docker Compose and package registry access)
1. Copy `.env.example` to `.env`. Replace placeholders with strong unique secrets. Use a URL-safe database password or URL-encode it in `DATABASE_URL_DOCKER`. Set a 32+ random byte JWT signing secret and a strong 14+ character demo password. Keep `.env` private.
2. `docker compose up --build -d` then `docker compose logs -f api`. Wait for migrations and seed to finish; inspect failures rather than bypass them.
3. Visit `http://localhost:5173`. Sign in as `maker@ayush-demo.invalid` or `reviewer@ayush-demo.invalid` with the configured demo password. A second synthetic tenant is available for isolation checks. API health: `http://localhost:3001/health`.
4. Only local loopback ports are exposed. Do not expose these demo credentials or services publicly. This is a development server, not a production deployment.
5. `docker compose down` stops services without deleting records. For synthetic-only reset, `docker compose down -v` destroys the demo database; never use it on real records. Before migration changes, back up the database with pg_dump and verify restore on a separate instance; use reviewed forward migrations, not destructive rollback.

## Verification
`npm test` uses Node 22 built-in test runner. `npm install`, `npm run db:generate`, `npm run db:migrate`, `npm run db:seed`, `npm run typecheck`, `npm run build` and `node tests/rest-smoke.mjs` require dependencies and a running local DB/API as applicable. Set env vars for local non-Docker invocation. CI workflow includes these checks. Generate and review lockfile, then switch to npm ci after successful dependency resolution. No dependency or container build has been verified in the authoring environment.

## Gate boundary
This is a candidate scaffold, not a completed G01. Read `docs/G01_GATE_REPORT.md` and `docs/G01_API.md`. Do not merge main or proceed to G02 until the remaining G01 acceptance items are implemented, tested and reviewed. No real AI, MCP, IoT, robotics, external government submissions, treatment workflows or customer data.
