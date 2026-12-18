CREATE TABLE "ToolExecution" (
 "id" TEXT NOT NULL PRIMARY KEY, "tenantId" TEXT NOT NULL, "siteId" TEXT NOT NULL,
 "actorId" TEXT NOT NULL, "traceId" TEXT NOT NULL, "tool" TEXT NOT NULL,
 "outcome" TEXT NOT NULL, "sourceCount" INTEGER NOT NULL CHECK ("sourceCount" >= 0),
 "durationMs" INTEGER NOT NULL CHECK ("durationMs" >= 0), "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CONSTRAINT "ToolExecution_site_fkey" FOREIGN KEY ("tenantId","siteId") REFERENCES "Site"("tenantId","id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "ToolExecution_tenantId_siteId_createdAt_idx" ON "ToolExecution"("tenantId","siteId","createdAt");
CREATE FUNCTION g05_no_tool_mutation() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'Tool execution audit is immutable'; END; $$;
CREATE TRIGGER tool_execution_immutable BEFORE UPDATE OR DELETE ON "ToolExecution" FOR EACH ROW EXECUTE FUNCTION g05_no_tool_mutation();
