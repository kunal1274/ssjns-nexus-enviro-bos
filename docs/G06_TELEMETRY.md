# G06 — Simulated monitoring and equipment integration

**Synthetic demonstration only.** Not an actual facility measurement, consent limit, lab certificate, engineering control or regulatory filing. Existing and proposed equipment are separated; actual authority and physical operating state stay unknown. No real device credentials, MQTT/OPC UA/Modbus, external service or actuator is implemented.

## Demonstrate
- Sign in as maker, open Monitoring & IoT. Review the 24h or 7d sample windows; freshness always uses current observation time, independent of period.
- Stack sample index: illustrative range exceedance. Temperature signal: illustrative within range. ETP pH sample: missing. ETP flow: expired calibration. Ambient sample: overdue. Equipment gateway: stale. Proposed gateway: missing. Dates are relative to first seed; fixtures age naturally and repeat seed does not manufacture fresh readings.
- Choose a point, then record an illustrative within-range, exceedance, wrong-unit, bad-quality or missing-calibration scenario. A bad unit/quality/calibration is retained as a quarantined event; it never contributes to the descriptive mean. Click Replay same event ID to verify safe retry. Events are immutable.
- Read-only users can inspect sample history, equipment status and MCP. Maker may only record explicit simulated events. No Start/Stop or capacity activation.
- Open User Journeys → Monitor simulated plant and environmental signals. AI & MCP → Connect & discover tools → get monitoring summary (period 24h or 7d) or get equipment status. Both share deterministic REST read services, source IDs and scope checks.

## Model and API
Additive migration: TelemetryDevice → MonitoringPoint → TelemetryCalibration (reviewed synthetic evidence reference) and TelemetryEvent. Immutable point range/calibration and event rows; configured demo points seeded once. Scope via composite tenant/site linkage; future version-management UI and additional configuration version history needed. Event identity is unique within tenant/site. Same payload retry returns original record; changed payload with same event ID returns 409. Unit, quality, calibration, reported observation time, server receipt time, rule version and raw canonical JSON preserved. Unregistered device/parameter rejected; cross-scope reads denied. Unsupported future timestamp rejected. No raw external data is accepted without authenticated simulation actor.
- GET /api/v1/sites/:siteId/telemetry/monitoring?period=24h (or 7d): bounded points and accepted/quarantined sample counts; mean is descriptive, not statutory.
- GET /api/v1/sites/:siteId/telemetry/equipment: simulated gateway freshness and alert summary, not machine operation.
- GET /api/v1/sites/:siteId/telemetry/history?pointId=...: latest 50 scoped immutable events.
- POST /api/v1/sites/:siteId/telemetry/events: application-authenticated synthetic event writer, strict eventId,deviceId,siteId,parameter,value,unit,quality,calibrationRef,observedAt,simulation:true. Actor derives tenant/site from authenticated membership; no real device ingress.
- MCP: get_monitoring_summary(siteId,period) and get_equipment_status(siteId); total 13 read tools incl scoped discovery. Unknown/invalid data is explicit. No MCP mutation.
- Each accepted record appends one audit and outbox event. Native and app backup/recovery include all four tables. Older app-format archives must be restored with matching migration manifest before forward migration, never into existing business DB.

## Production extension and remaining limitations
Demo ranges are arbitrary educational bands; not CPCB/SPCB limits. C10/C11/C12/C20 are synthetic design controls only. Independent EHS expert must approve real measurement types, standards, units, calibration, sampling, laboratory workflows, versioned averaging and permit applicability. Device enrollment/credential rotation, MQTT/edge adapters, signed device identity, event-time processing, high-volume time-series storage/indexes, alert escalations, historian retention, and physical connectivity are future features. A simulator user is not a device principal. Add versioned rules and calibration lifecycle, hardware UAT, security and disaster recovery before connecting actual equipment. No regulator submission or actuators.
