-- Forward migration: preserve existing sites, permits and immutable evidence.
CREATE TABLE "Company" ("tenantId" text NOT NULL REFERENCES "Tenant"(id),id text NOT NULL,name text NOT NULL,PRIMARY KEY("tenantId",id),UNIQUE("tenantId",name));
INSERT INTO "Company" ("tenantId",id,name) SELECT DISTINCT "tenantId",'company-'||md5("companyName"),"companyName" FROM "Site";
ALTER TABLE "Site" ADD COLUMN "companyId" text;
UPDATE "Site" SET "companyId"='company-'||md5("companyName");
ALTER TABLE "Site" ALTER COLUMN "companyId" SET NOT NULL;
ALTER TABLE "Site" ADD CONSTRAINT "Site_company_scope_fk" FOREIGN KEY ("tenantId","companyId") REFERENCES "Company"("tenantId",id);
ALTER TABLE "RuleVersion" ADD COLUMN "reviewerId" text, ADD COLUMN "reviewedAt" timestamp(3);
ALTER TABLE "RuleVersion" ADD CONSTRAINT "RuleVersion_review_check" CHECK (status IN ('DRAFT','APPROVED','REJECTED') AND ((status='DRAFT' AND "reviewerId" IS NULL AND "reviewedAt" IS NULL) OR (status<>'DRAFT' AND "reviewerId" IS NOT NULL AND "reviewerId"<>"createdBy" AND "reviewedAt" IS NOT NULL)));
CREATE FUNCTION immutable_rule_body() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF TG_OP = 'DELETE' THEN RAISE EXCEPTION 'Regulatory rules cannot be deleted'; END IF;
 IF OLD.status<>'DRAFT' OR NEW.status NOT IN ('APPROVED','REJECTED') OR
 (to_jsonb(OLD) - 'status' - 'reviewerId' - 'reviewedAt') IS DISTINCT FROM (to_jsonb(NEW) - 'status' - 'reviewerId' - 'reviewedAt')
 THEN RAISE EXCEPTION 'Rule version immutable; add a new version'; END IF;
 RETURN NEW;
END;
$$;
CREATE TRIGGER rule_version_immutable BEFORE UPDATE OR DELETE ON "RuleVersion" FOR EACH ROW EXECUTE FUNCTION immutable_rule_body();
CREATE TABLE "EvidencePayload" ("evidenceId" text PRIMARY KEY,"tenantId" text NOT NULL,"siteId" text NOT NULL,content text NOT NULL CHECK(octet_length(content) BETWEEN 1 AND 16384),UNIQUE("tenantId","siteId","evidenceId"),FOREIGN KEY("tenantId","siteId","evidenceId") REFERENCES "Evidence"("tenantId","siteId",id));
CREATE TABLE "EvidenceReview" ("evidenceId" text PRIMARY KEY,"tenantId" text NOT NULL,"siteId" text NOT NULL,"reviewerId" text NOT NULL,outcome text NOT NULL CHECK(outcome IN ('ACCEPTED','REJECTED')),reason text NOT NULL CHECK(length(trim(reason))>0),"reviewedAt" timestamp(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,UNIQUE("tenantId","siteId","evidenceId"),FOREIGN KEY("tenantId","siteId","evidenceId") REFERENCES "Evidence"("tenantId","siteId",id));
CREATE TABLE "EvidenceHold" (id text PRIMARY KEY,"tenantId" text NOT NULL,"siteId" text NOT NULL,"evidenceId" text NOT NULL,reason text NOT NULL CHECK(length(trim(reason))>0),"createdBy" text NOT NULL,"createdAt" timestamp(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,FOREIGN KEY("tenantId","siteId","evidenceId") REFERENCES "Evidence"("tenantId","siteId",id));
CREATE TRIGGER evidence_payload_immutable BEFORE UPDATE OR DELETE ON "EvidencePayload" FOR EACH ROW EXECUTE FUNCTION prevent_mutation();
CREATE TRIGGER evidence_review_immutable BEFORE UPDATE OR DELETE ON "EvidenceReview" FOR EACH ROW EXECUTE FUNCTION prevent_mutation();
CREATE TRIGGER evidence_hold_immutable BEFORE UPDATE OR DELETE ON "EvidenceHold" FOR EACH ROW EXECUTE FUNCTION prevent_mutation();
-- Database guards: reject a mismatched reviewer even if API validation is bypassed.
CREATE FUNCTION check_evidence_review_actor() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF EXISTS (SELECT 1 FROM "Evidence" e WHERE e.id=NEW."evidenceId" AND e."tenantId"=NEW."tenantId" AND e."siteId"=NEW."siteId" AND e."createdBy"=NEW."reviewerId") THEN RAISE EXCEPTION 'Evidence creator cannot review own record'; END IF;
 RETURN NEW;
END;
$$;
CREATE TRIGGER evidence_review_actor BEFORE INSERT ON "EvidenceReview" FOR EACH ROW EXECUTE FUNCTION check_evidence_review_actor();
