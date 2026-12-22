CREATE TABLE "TelemetryDevice" (
 "id" TEXT NOT NULL PRIMARY KEY, "tenantId" TEXT NOT NULL, "siteId" TEXT NOT NULL, "code" TEXT NOT NULL, "name" TEXT NOT NULL,
 "scope" TEXT NOT NULL CHECK ("scope" IN ('EXISTING','EXPANSION')), "simulation" BOOLEAN NOT NULL DEFAULT true CHECK ("simulation"),
 CONSTRAINT "TelemetryDevice_site_fkey" FOREIGN KEY ("tenantId","siteId") REFERENCES "Site"("tenantId","id") ON DELETE RESTRICT ON UPDATE CASCADE,
 UNIQUE ("tenantId","siteId","id"), UNIQUE ("tenantId","siteId","code")
);
CREATE TABLE "MonitoringPoint" (
 "id" TEXT NOT NULL PRIMARY KEY, "tenantId" TEXT NOT NULL, "siteId" TEXT NOT NULL, "deviceId" TEXT NOT NULL,
 "parameter" TEXT NOT NULL, "label" TEXT NOT NULL, "sourceType" TEXT NOT NULL CHECK ("sourceType" IN ('SENSOR','LAB_SAMPLE','HEARTBEAT')),
 "unit" TEXT NOT NULL, "minValue" DECIMAL(15,3), "maxValue" DECIMAL(15,3), "freshnessMinutes" INTEGER NOT NULL CHECK ("freshnessMinutes">0),
 "ruleVersion" TEXT NOT NULL, CHECK ("minValue" IS NULL OR "maxValue" IS NULL OR "minValue"<="maxValue"),
 CONSTRAINT "MonitoringPoint_device_fkey" FOREIGN KEY ("tenantId","siteId","deviceId") REFERENCES "TelemetryDevice"("tenantId","siteId","id") ON DELETE RESTRICT ON UPDATE CASCADE,
 UNIQUE ("tenantId","siteId","id"), UNIQUE ("tenantId","siteId","deviceId","parameter")
);
CREATE TABLE "TelemetryCalibration" (
 "id" TEXT NOT NULL PRIMARY KEY, "tenantId" TEXT NOT NULL, "siteId" TEXT NOT NULL,"pointId" TEXT NOT NULL,
 "validFrom" TIMESTAMP(3) NOT NULL,"validUntil" TIMESTAMP(3) NOT NULL,"evidenceId" TEXT NOT NULL,
 CHECK ("validUntil">="validFrom"),
 CONSTRAINT "TelemetryCalibration_point_fkey" FOREIGN KEY ("tenantId","siteId","pointId") REFERENCES "MonitoringPoint"("tenantId","siteId","id") ON DELETE RESTRICT ON UPDATE CASCADE,
 CONSTRAINT "TelemetryCalibration_evidence_fkey" FOREIGN KEY ("tenantId","siteId","evidenceId") REFERENCES "Evidence"("tenantId","siteId","id") ON DELETE RESTRICT ON UPDATE CASCADE,
 UNIQUE ("tenantId","siteId","id")
);
CREATE INDEX "TelemetryCalibration_tenantId_siteId_pointId_validUntil_idx" ON "TelemetryCalibration"("tenantId","siteId","pointId","validUntil");
CREATE TABLE "TelemetryEvent" (
 "id" TEXT NOT NULL PRIMARY KEY, "tenantId" TEXT NOT NULL,"siteId" TEXT NOT NULL,"pointId" TEXT NOT NULL,"eventId" TEXT NOT NULL,
 "observedAt" TIMESTAMP(3) NOT NULL,"receivedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,"value" DECIMAL(15,3) NOT NULL,
 "unit" TEXT NOT NULL,"quality" TEXT NOT NULL CHECK ("quality" IN ('GOOD','BAD','UNCERTAIN')),"calibrationRef" TEXT,
 "assessment" TEXT NOT NULL CHECK ("assessment" IN ('SIMULATED_WITHIN_RANGE','SIMULATED_EXCEEDANCE','INVALID_UNIT','QUALITY_UNKNOWN','CALIBRATION_UNKNOWN','CALIBRATION_EXPIRED')),
 "ruleVersion" TEXT NOT NULL,"digest" TEXT NOT NULL,"raw" JSONB NOT NULL,"actorId" TEXT NOT NULL,"simulation" BOOLEAN NOT NULL DEFAULT true CHECK ("simulation"),
 CONSTRAINT "TelemetryEvent_point_fkey" FOREIGN KEY ("tenantId","siteId","pointId") REFERENCES "MonitoringPoint"("tenantId","siteId","id") ON DELETE RESTRICT ON UPDATE CASCADE,
 UNIQUE ("tenantId","siteId","eventId")
);
CREATE INDEX "TelemetryEvent_tenantId_siteId_pointId_observedAt_idx" ON "TelemetryEvent"("tenantId","siteId","pointId","observedAt");
CREATE FUNCTION g06_immutable() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'Synthetic telemetry records are append-only'; END; $$;
CREATE TRIGGER telemetry_event_immutable BEFORE UPDATE OR DELETE ON "TelemetryEvent" FOR EACH ROW EXECUTE FUNCTION g06_immutable();
CREATE TRIGGER telemetry_point_immutable BEFORE UPDATE OR DELETE ON "MonitoringPoint" FOR EACH ROW EXECUTE FUNCTION g06_immutable();
CREATE TRIGGER telemetry_calibration_immutable BEFORE UPDATE OR DELETE ON "TelemetryCalibration" FOR EACH ROW EXECUTE FUNCTION g06_immutable();
