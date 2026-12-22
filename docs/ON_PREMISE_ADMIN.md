# On-premise administration — G07 branch (G03 administration retained)

This is a synthetic sales/development environment, not a hardened production installer. Hostinger, real plant systems, external access, and production cutover are expressly out of this gate. Keep the repository private before storing customer-specific material. Never put real data, .env, recovery archives, credentials or customer attachments in Git. Use encrypted storage and a separate physical/offsite backup location.

## Install on another machine

1. Install Git and Docker Desktop on macOS/Windows (WSL2 backend on Windows), or Docker Engine plus Docker Compose v2 on Ubuntu. Start Docker. Node.js 22+ is optional for host build/testing. Verify with `git --version`, `docker version`, `docker compose version`.
2. From parent directory:
   ```bash
   git clone --branch feature/g07-release-assurance https://github.com/kunal1274/ssjns-nexus-enviro-bos.git
   cd ssjns-nexus-enviro-bos
   ```
3. From the repo root, copy .env.example to .env (`cp .env.example .env` on Bash; `Copy-Item .env.example .env` on PowerShell). Set POSTGRES_PASSWORD, DATABASE_URL and DATABASE_URL_DOCKER consistently (URL-encode reserved characters); generate strong unique JWT_SECRET (32+ random bytes) and DEMO_PASSWORD (14+ chars). The example is deliberately not usable as-is. Do not modify/replace an existing .env without reviewing it. Docker PostgreSQL creation-time password is not automatically rotated by editing .env after initial provisioning.
4. `docker compose up -d --build`; `docker compose ps -a`; `docker compose logs --tail=80 api`. Verify API: `curl -f http://localhost:3001/health` or PowerShell `Invoke-RestMethod http://localhost:3001/health`. Open http://localhost:5173. Login with synthetic `admin@ayush-demo.invalid` and the configured DEMO_PASSWORD for Administration. Maker/reviewer do not have the menu.
5. Build/check from repository root (Node 22+): `npm ci`, `npm run db:generate`, `npm run typecheck`, `npm test`, `npm run build`. Root scripts run workspace scripts; UI artifact is apps/web/dist; API uses tsx development runtime, not separate compiled production release. Dependency graph is locked in package-lock.json and verified with npm ci on G07 CI.
6. Administration > Install & run / Docker commands / Recovery scripts shows copyable OS-specific commands. No shell can be executed remotely from the browser. Run only in a trusted local terminal. `docker compose down` preserves named volume; do not use `down -v`. `restart` does not rebuild or reload changed environment; use `up -d --build` or `up -d --force-recreate api` as appropriate.
7. Move the application by cloning and configuring secrets separately; move data via a verified recovery archive, not by blindly copying Docker volumes across systems. Backup and restore target must be verified before separately changing application connection settings. A demo startup currently reseeds fixture passwords; never start the demo seed against a recovered business database. Production promotion/runbook and non-demo startup are future work.

## Application JSON snapshots

Tenant admin must have backup permission at **every site in their tenant**. Tenant archive exports the tenant and all its registered app data including evidence, events and referenced standard role definitions, but omits password hashes. Other tenants are denied. Deployment admin can export one business tenant or all application tables, including platform administration and credential hashes. The full JSON export is a logical application snapshot, not a native PostgreSQL schema or physical cluster backup. All exports are sensitive; full archive is especially restricted. Format/schema version, exact migration manifest, record counts and SHA-256 are stored. Checksum detects corruption, not authenticity. Do not upload untrusted or altered files. Maximum 7 MiB, 10,000 rows/table and 50,000 total; use native archive for large datasets. Export and validation/restore actions are audited; a backup does not include its own post-export audit entry. Roles and schema must match the current release.

### Enable deployment administrator and isolated recovery database
Do this only on a local demo stack. Existing tenant stack remains running; no active DB is overwritten.

1. Set in private .env:
   - DEVOPS_ADMIN_ENABLED=true
   - DEVOPS_ADMIN_EMAIL=devops@ratxen-demo.invalid
   - DEVOPS_ADMIN_PASSWORD: strong separate 18+ character password, different from DEMO_PASSWORD
   - RECOVERY_DATABASE_URL=postgresql://enviro:<URL-encoded POSTGRES_PASSWORD>@db:5432/enviro_recovery_demo
2. Create a new unused database: `docker compose exec -T db createdb -U enviro enviro_recovery_demo` (if it exists, choose a new unique recovery name; never drop existing data).
3. `docker compose up -d --force-recreate api` and confirm API health.
4. Migrate ONLY the recovery database:
   ```bash
   docker compose exec -T api sh -c 'DATABASE_URL="$RECOVERY_DATABASE_URL" npm run db:migrate'
   ```
   Do not seed the recovery DB.
5. Sign in as deployment admin using the configured credential. Administration > Backup & recovery > select tenant or full archive; download to secure storage. Upload a trusted JSON snapshot and review checksum, scope/counts, migration list. Type RESTORE TO EMPTY RECOVERY DATABASE and click restore. The server validates exact migration manifests and data, locks recovery tables, refuses all nonempty targets, inserts in FK order transactionally, verifies each count and commits or rolls back entirely. Tenant administrators can validate own snapshot but cannot execute restore. Preview validates structure/checksum, not FK/business authenticity; constraints checked on restore. Deployment role requires enabled configuration, exact platform tenant, user and email.
6. Verify restored data outside the live stack. Snapshot restores tenant accounts disabled with random unusable passwords. For a FULL snapshot, original account hashes remain; JWT secret is deployment configuration, not in DB archive.
7. To activate an existing recovered tenant account, authorized local operator may use npm run db:recover-user from API container with RECOVERY_TENANT_ID, RECOVERY_USER_EMAIL, RECOVERY_USER_PASSWORD (18+ unique, securely supplied environment variables). Script restricts target to recovery database and records audit. Example Bash using secret prompt:
   ```bash
   export RECOVERY_TENANT_ID=ayush-demo
   export RECOVERY_USER_EMAIL=admin@ayush-demo.invalid
   read -rs -p 'New recovery-only password: ' RECOVERY_USER_PASSWORD; echo
   export RECOVERY_USER_PASSWORD
   docker compose exec -T -e RECOVERY_TENANT_ID -e RECOVERY_USER_EMAIL -e RECOVERY_USER_PASSWORD api npm run db:recover-user
   unset RECOVERY_USER_PASSWORD
   ```
   Windows operators should supply the same variables through their approved secure secret process, then run the same docker compose exec command. Do not include passwords in source/history. This does not promote the recovered database.
8. Disable DEVOPS_ADMIN_ENABLED and clear temporary recovery settings when finished; recreate API. Source and destination may use same DB server for demo; actual disaster recovery must store encrypted copies outside this machine/instance and test a separate deployment.

## Native PostgreSQL archive

From root with db running (Bash on macOS/Linux; PowerShell on Windows):
```bash
bash scripts/backup-db.sh
bash scripts/restore-db.sh backups/YOUR_BACKUP.dump enviro_recovery_native
```
```powershell
.\scripts\backup-db.ps1
.\scripts\restore-db.ps1 -File backups/YOUR_BACKUP.dump -Target enviro_recovery_native
```
Only restore trusted pg_dump custom archives from this deployment/version; PostgreSQL dumps may contain executable database objects. Scripts use pg_dump -Fc, pg_restore --list, docker compose cp, createdb, pg_restore --single-transaction --exit-on-error --no-owner --no-acl, then confirm DB name and tenant count. No DROP, --clean, or source target. Native restore creates its own blank DB; do not migrate before native restore. A failed native restore can leave an empty recovery database; use another fresh name after investigating. It captures the database, not cluster roles, server configuration, .env, disk-level backups or external object stores. Store encrypted/offsite copies, verify integrity and recovery, and plan key management, RPO/RTO and cutover separately.

## Barcode demo
Operations > Collections & trips: generate unique local Code 128 identifier, print/download PNG, record package against a collection; use image upload or USB scanner keyboard input, or camera where permission and secure context permit. Operations > Trace & receipt: scan or enter identifier then look up recorded custody chain. Local labels are synthetic; external formats are not certified and duplicate identifiers are still rejected by the server. Barcode images/video decoded locally; camera hardware, print quality and actual regulatory barcode compatibility require manual testing.

G07 upgrade: take native backup first, switch to feature/g07-release-assurance and rebuild. Recovery snapshots are migration-manifest-specific; restore a pre-G04 archive in the matching G03 release, then forward migrate separately.
