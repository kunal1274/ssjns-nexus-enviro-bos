# G08A UI refinement — presentation-only review gate
19 December 2026 | Base G08A.1 verified runtime | no feature expansion

## Design reference
https://dribbble.com/shots/25835040-Waste-Management-System — Sam, waste management dashboard. Inspiration: quiet canvas, focused green accents, compact controls, clearly grouped operational measurements and visual data hierarchy. Nexus Enviro uses its own brand, application shell, navigation grouping and data presentation. Do not reproduce the reference's screen, images, map, or invented values. No GIS/routing or additional IoT feature is implemented.

## Changes
- `apps/web/src/theme.css`: shared visual tokens and coherent navigation, forms, buttons, tables, status messages, charts, projects, administration, reports, telemetry, MCP and journey presentation. Original functional styles retained; presentation theme layered after them. Light work area / original dark green navigation, responsive grid and mobile menu, visible focus and reduced motion support.
- `apps/web/src/main.tsx`: grouped, permission-filtered existing sidebar links; active page semantics; responsive navigation disclosure and refined login/heading. Existing permissions, request plumbing, sessions, labels, action forms, and guide behavior retained. No new sidebar module.
- `apps/web/src/control-tower.tsx`: compact existing operations/expansion switch and refresh control, readable range filter, accent metric hierarchy, chart and integration panel using the existing API-backed data. Distinguish recorded and unknown; never invent connectivity or certifications.
- `tests/e2e/g01.spec.ts`: capture real seeded login/control tower/expansion screenshots (desktop and mobile), assert active navigation and no page-level horizontal overflow at 390px and exercise mobile menu. Existing business and security assertions remain.

## Boundary and review
No new package, database schema, migration, seed, route, permission, tax/rule, MCP tool or regulator integration. G08A.2 synthetic dataset remains next; no customer data. Existing guides and all controls remain. Run existing GitHub CI, including typecheck/build, domain/integration, nine Playwright cases and recovery/Compose smoke. No separately configured lint task; hygiene checks remain. Review browser screenshots and test results; no claim of actual Mac/client UAT. Return to previous reviewed branch and rebuild to roll back; retain database and local .env, backup before changing versions. No merge or production launch.
