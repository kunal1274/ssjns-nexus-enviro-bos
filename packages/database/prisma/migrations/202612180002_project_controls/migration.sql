-- Additive L0 project controls. Existing permits/evidence never modified.
ALTER TABLE "Permit" ADD CONSTRAINT "Permit_tenantId_siteId_id_key" UNIQUE ("tenantId","siteId","id");
CREATE TABLE "Project" (
 "id" TEXT PRIMARY KEY, "tenantId" TEXT NOT NULL, "siteId" TEXT NOT NULL, "code" TEXT NOT NULL, "name" TEXT NOT NULL,
 "description" TEXT NOT NULL, "proposedCapacity" DECIMAL(14,3) NOT NULL CHECK ("proposedCapacity">0), "createdBy" TEXT NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 UNIQUE ("tenantId","siteId","id"), UNIQUE ("tenantId","siteId","code"),
 FOREIGN KEY ("tenantId","siteId") REFERENCES "Site"("tenantId","id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE TABLE "WorkPackage" (
 "id" TEXT PRIMARY KEY, "tenantId" TEXT NOT NULL, "siteId" TEXT NOT NULL, "projectId" TEXT NOT NULL, "parentId" TEXT,
 "code" TEXT NOT NULL,"name" TEXT NOT NULL,"owner" TEXT NOT NULL,"startAt" TIMESTAMP(3) NOT NULL,"dueAt" TIMESTAMP(3) NOT NULL,
 "progress" INTEGER NOT NULL DEFAULT 0 CHECK ("progress" BETWEEN 0 AND 100),"completedAt" TIMESTAMP(3),
 CHECK ("dueAt">="startAt"), CHECK (("progress"=100)=("completedAt" IS NOT NULL)), CHECK ("parentId" IS DISTINCT FROM "id"),
 UNIQUE ("tenantId","siteId","projectId","id"), UNIQUE ("tenantId","siteId","projectId","code"),
 FOREIGN KEY ("tenantId","siteId","projectId") REFERENCES "Project"("tenantId","siteId","id") ON DELETE RESTRICT ON UPDATE CASCADE,
 FOREIGN KEY ("tenantId","siteId","projectId","parentId") REFERENCES "WorkPackage"("tenantId","siteId","projectId","id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE TABLE "ProjectBudget" (
 "id" TEXT PRIMARY KEY, "tenantId" TEXT NOT NULL,"siteId" TEXT NOT NULL,"projectId" TEXT NOT NULL,"version" INTEGER NOT NULL CHECK ("version">0),
 "status" TEXT NOT NULL DEFAULT 'DRAFT' CHECK ("status" IN ('DRAFT','APPROVED','SUPERSEDED')),"createdBy" TEXT NOT NULL,"approvedBy" TEXT,"approvedAt" TIMESTAMP(3),
 CHECK (("status"='DRAFT' AND "approvedBy" IS NULL AND "approvedAt" IS NULL) OR ("status" IN ('APPROVED','SUPERSEDED') AND "approvedBy" IS NOT NULL AND "approvedBy"<>"createdBy" AND "approvedAt" IS NOT NULL)),
 UNIQUE ("tenantId","siteId","projectId","id"), UNIQUE ("tenantId","siteId","projectId","version"),
 FOREIGN KEY ("tenantId","siteId","projectId") REFERENCES "Project"("tenantId","siteId","id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "ProjectBudget_one_active" ON "ProjectBudget" ("tenantId","siteId","projectId") WHERE "status"='APPROVED';
CREATE TABLE "ProjectBudgetLine" (
 "id" TEXT PRIMARY KEY,"tenantId" TEXT NOT NULL,"siteId" TEXT NOT NULL,"projectId" TEXT NOT NULL,"budgetId" TEXT NOT NULL,"workId" TEXT NOT NULL,"amount" DECIMAL(14,2) NOT NULL CHECK ("amount">0),
 UNIQUE ("budgetId","workId"),
 FOREIGN KEY ("tenantId","siteId","projectId","budgetId") REFERENCES "ProjectBudget"("tenantId","siteId","projectId","id") ON DELETE RESTRICT ON UPDATE CASCADE,
 FOREIGN KEY ("tenantId","siteId","projectId","workId") REFERENCES "WorkPackage"("tenantId","siteId","projectId","id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE TABLE "ProjectOrder" (
 "id" TEXT PRIMARY KEY,"tenantId" TEXT NOT NULL,"siteId" TEXT NOT NULL,"projectId" TEXT NOT NULL,"workId" TEXT NOT NULL,"number" TEXT NOT NULL,"vendor" TEXT NOT NULL,
 "amount" DECIMAL(14,2) NOT NULL CHECK ("amount">0),"createdBy" TEXT NOT NULL,"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 UNIQUE ("tenantId","siteId","projectId","workId","id"), UNIQUE ("tenantId","siteId","number"),
 FOREIGN KEY ("tenantId","siteId","projectId","workId") REFERENCES "WorkPackage"("tenantId","siteId","projectId","id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE TABLE "ProjectCost" (
 "id" TEXT PRIMARY KEY,"tenantId" TEXT NOT NULL,"siteId" TEXT NOT NULL,"projectId" TEXT NOT NULL,"workId" TEXT NOT NULL,"orderId" TEXT,
 "reference" TEXT NOT NULL,"amount" DECIMAL(14,2) NOT NULL CHECK ("amount">0),"createdBy" TEXT NOT NULL,"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 UNIQUE ("tenantId","siteId","reference"),
 FOREIGN KEY ("tenantId","siteId","projectId","workId") REFERENCES "WorkPackage"("tenantId","siteId","projectId","id") ON DELETE RESTRICT ON UPDATE CASCADE,
 FOREIGN KEY ("tenantId","siteId","projectId","workId","orderId") REFERENCES "ProjectOrder"("tenantId","siteId","projectId","workId","id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE TABLE "ProjectCondition" (
 "id" TEXT PRIMARY KEY,"tenantId" TEXT NOT NULL,"siteId" TEXT NOT NULL,"projectId" TEXT NOT NULL,"kind" TEXT NOT NULL,"description" TEXT NOT NULL,"owner" TEXT NOT NULL,
 "dueAt" TIMESTAMP(3) NOT NULL,"scope" TEXT NOT NULL CHECK ("scope" IN ('EXISTING','EXPANSION')),"permitId" TEXT,"evidenceId" TEXT,
 "status" TEXT NOT NULL DEFAULT 'OPEN' CHECK ("status" IN ('OPEN','DEMO_REVIEWED')),"createdBy" TEXT NOT NULL,"reviewedBy" TEXT,"reviewedAt" TIMESTAMP(3),
 CHECK ("status"='OPEN' OR ("evidenceId" IS NOT NULL AND "reviewedBy" IS NOT NULL AND "reviewedBy"<>"createdBy" AND "reviewedAt" IS NOT NULL)),
 FOREIGN KEY ("tenantId","siteId","projectId") REFERENCES "Project"("tenantId","siteId","id") ON DELETE RESTRICT ON UPDATE CASCADE,
 FOREIGN KEY ("tenantId","siteId","permitId") REFERENCES "Permit"("tenantId","siteId","id") ON DELETE RESTRICT ON UPDATE CASCADE,
 FOREIGN KEY ("tenantId","siteId","evidenceId") REFERENCES "Evidence"("tenantId","siteId","id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "ProjectCondition_scope_idx" ON "ProjectCondition" ("tenantId","siteId","projectId");
CREATE TABLE "CapacityChange" (
 "id" TEXT PRIMARY KEY,"tenantId" TEXT NOT NULL,"siteId" TEXT NOT NULL,"projectId" TEXT NOT NULL,"equipment" TEXT NOT NULL,"proposedCapacity" DECIMAL(14,3) NOT NULL CHECK ("proposedCapacity">0),
 "reason" TEXT NOT NULL,"createdBy" TEXT NOT NULL,"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY ("tenantId","siteId","projectId") REFERENCES "Project"("tenantId","siteId","id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "CapacityChange_scope_idx" ON "CapacityChange" ("tenantId","siteId","projectId");
CREATE TABLE "ProjectMutation" (
 "tenantId" TEXT NOT NULL,"siteId" TEXT NOT NULL,"actorId" TEXT NOT NULL,"key" TEXT NOT NULL,"digest" TEXT NOT NULL,"response" JSONB NOT NULL,"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY ("tenantId","siteId","actorId","key")
);
-- Immutable transaction entries: correction/reversal workflows are future scope.
CREATE FUNCTION prevent_project_ledger_rewrite() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN RAISE EXCEPTION 'Append-only project ledger'; END;
$$;
CREATE TRIGGER project_cost_immutable BEFORE UPDATE OR DELETE ON "ProjectCost" FOR EACH ROW EXECUTE FUNCTION prevent_project_ledger_rewrite();
CREATE TRIGGER project_order_immutable BEFORE UPDATE OR DELETE ON "ProjectOrder" FOR EACH ROW EXECUTE FUNCTION prevent_project_ledger_rewrite();
CREATE TRIGGER project_budget_line_immutable BEFORE UPDATE OR DELETE ON "ProjectBudgetLine" FOR EACH ROW EXECUTE FUNCTION prevent_project_ledger_rewrite();
CREATE TRIGGER capacity_change_immutable BEFORE UPDATE OR DELETE ON "CapacityChange" FOR EACH ROW EXECUTE FUNCTION prevent_project_ledger_rewrite();
