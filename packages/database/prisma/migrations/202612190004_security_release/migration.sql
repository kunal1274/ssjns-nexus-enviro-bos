-- General audit history is append-only. PostgreSQL owner remains trusted; production uses separate runtime roles.
CREATE TRIGGER audit_event_immutable BEFORE UPDATE OR DELETE ON "AuditEvent" FOR EACH ROW EXECUTE FUNCTION prevent_mutation();
ALTER TABLE "AuditEvent" ADD CONSTRAINT "AuditEvent_tenantId_siteId_fkey" FOREIGN KEY ("tenantId","siteId") REFERENCES "Site"("tenantId","id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "OutboxEvent" ADD CONSTRAINT "OutboxEvent_tenantId_siteId_fkey" FOREIGN KEY ("tenantId","siteId") REFERENCES "Site"("tenantId","id") ON DELETE RESTRICT ON UPDATE CASCADE;
