# G03 REST contract — synthetic operations
Base /api/v1/sites/:siteId/operations. Bearer session and scoped permission. All POST require Idempotency-Key; identical retry returns recorded response (200); new write 201; conflict 409. Other errors 400 invalid, 401 unauthenticated, 403 scope/permission, 404 scoped resource not found. All quantities positive decimal strings kg, up to 3 decimal places (residue may be zero); demo rate INR two decimals. GPS optional pair and simulated only. Dates ISO; daily register UTC date.
| Method/path | Input/permission |
|---|---|
| GET / | ops:read; scoped master/collection/barcode lists and demo taxonomy |
| GET /trace?barcode= | ops:read; event history, mass balance and exception states |
| GET /register?date=YYYY-MM-DD | ops:read; category totals and barcode daily balance |
| GET /cases | safety:read; cases and action history |
| GET /workers | safety:read; synthetic status-only readiness |
| POST /customers | ops:write {code,name,serviceZone,contactRef} |
| POST /contracts | ops:write {customerId,reference,starts,ends,chargingMethod,demoRate,categories} |
| POST /trips | ops:write {reference,vehicleRef,driverRef,serviceZone,gpsLat?,gpsLon?,labelEvidenceId?} |
| POST /collections | ops:write {reference,contractId,tripId,dueAt} |
| POST /collections/:collectionId/scan | ops:write {barcode,barcodeSource,category,generatedAt:null or ISO,collectedKg} |
| POST /collections/:collectionId/missed | ops:write {reason,owner} |
| POST /waste/:wasteId/receipt | ops:write {receivedKg,reference} |
| POST /waste/:wasteId/exception-review | ops:review {issue:VARIANCE or AGE,reason,safeguard,evidenceId} |
| POST /waste/:wasteId/treatment | ops:write {method,equipmentRef,workerRef,procedureVersion,measurementRef,testOutcome:DEMO_ACCEPTED,residueKg,evidenceId} |
| POST /recipients | ops:write {name,scope:DEMO_RESIDUE,validUntil,evidenceId} |
| POST /waste/:wasteId/disposal | ops:write {recipientId,dispatchedKg,acknowledgement,evidenceId} |
| POST /cases | safety:write {reference,kind,severity,description,owner,occurredAt,dueAt,wasteId?} |
| POST /cases/:caseId/actions | safety:write {kind:NOTIFICATION or CAPA,note,evidenceId} |
| POST /cases/:caseId/close | safety:review {note,evidenceId} |
| POST /workers | safety:write {workerRef,trainingUntil:null or ISO,ppeReady,healthFitness,vaccinationStatus} |
Taxonomy categories DEMO_YELLOW/RED/WHITE/BLUE; opaque SIM_A/B/C/D; version SIM-2026-01. No real processing config. Charging PER_KG/PER_COLLECTION/FIXED_MONTHLY; no accounting posted. Evidence SHA256 and independently reviewed synthetic content validated. No direct AI/robot control. Later read-only MCP calls should use the scoped shared read services, not raw SQL.
