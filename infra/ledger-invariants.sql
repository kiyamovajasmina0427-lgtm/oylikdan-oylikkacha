-- Additive candidate applied only to a fresh isolated DB after prisma db push.
BEGIN;
ALTER TABLE "FinancePosting" ADD CONSTRAINT "finance_posting_nonzero" CHECK ("amountMinor" <> 0);
ALTER TABLE "FinanceAccount" ADD CONSTRAINT "finance_goal_target" CHECK ("targetMinor" IS NULL OR ("kind"='SAVINGS' AND "targetMinor">0));
ALTER TABLE "FinancePlan" ADD CONSTRAINT "finance_plan_state" CHECK ("amountMinor">0 AND (("status" IN ('PENDING','CANCELLED') AND "settledJournalId" IS NULL) OR ("status" IN ('SETTLED','REVERSED') AND "settledJournalId" IS NOT NULL)));
ALTER TABLE "FinanceCycle" ADD CONSTRAINT "finance_cycle_nonnegative" CHECK ("reserveMinor">=0 AND "dailySpendMinor">=0);
CREATE FUNCTION oylik_immutable() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN RAISE EXCEPTION 'append-only financial record' USING ERRCODE='23514'; END $$;
CREATE TRIGGER finance_posting_immutable BEFORE UPDATE OR DELETE ON "FinancePosting" FOR EACH ROW EXECUTE FUNCTION oylik_immutable();
CREATE TRIGGER finance_import_immutable BEFORE UPDATE OR DELETE ON "FinanceImport" FOR EACH ROW EXECUTE FUNCTION oylik_immutable();
CREATE FUNCTION oylik_account_guard() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF TG_OP='DELETE' THEN RAISE EXCEPTION 'account deletion forbidden' USING ERRCODE='23514'; END IF;
 IF NEW IS DISTINCT FROM OLD THEN RAISE EXCEPTION 'account metadata immutable' USING ERRCODE='23514'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER finance_account_guard BEFORE UPDATE OR DELETE ON "FinanceAccount" FOR EACH ROW EXECUTE FUNCTION oylik_account_guard();
CREATE FUNCTION oylik_journal_guard() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF TG_OP='INSERT' THEN
  PERFORM 1 FROM "Workspace" WHERE id=NEW."workspaceId" FOR UPDATE;
  IF NEW.sealed THEN RAISE EXCEPTION 'journal starts unsealed' USING ERRCODE='23514'; END IF;
  RETURN NEW;
 END IF;
 IF TG_OP='UPDATE' THEN
  IF NOT OLD.sealed AND NEW.sealed AND (to_jsonb(OLD)-'sealed')=(to_jsonb(NEW)-'sealed') THEN RETURN NEW; END IF;
 END IF;
 RAISE EXCEPTION 'journal immutable' USING ERRCODE='23514';
END $$;
CREATE TRIGGER finance_journal_guard BEFORE INSERT OR UPDATE OR DELETE ON "FinanceJournal" FOR EACH ROW EXECUTE FUNCTION oylik_journal_guard();
CREATE FUNCTION oylik_posting_guard() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE ws text; closed boolean; account_ws text;
BEGIN
 SELECT "workspaceId",sealed INTO ws,closed FROM "FinanceJournal" WHERE id=NEW."journalId" FOR UPDATE;
 SELECT "workspaceId" INTO account_ws FROM "FinanceAccount" WHERE id=NEW."accountId";
 IF ws IS NULL OR account_ws IS DISTINCT FROM ws OR closed THEN RAISE EXCEPTION 'sealed or cross-workspace posting' USING ERRCODE='23514'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER finance_posting_guard BEFORE INSERT ON "FinancePosting" FOR EACH ROW EXECUTE FUNCTION oylik_posting_guard();
CREATE FUNCTION oylik_journal_check() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE j "FinanceJournal"%ROWTYPE; n bigint; total numeric; original "FinanceJournal"%ROWTYPE;
BEGIN
 SELECT * INTO j FROM "FinanceJournal" WHERE id=NEW.id;
 SELECT count(*),coalesce(sum("amountMinor"),0) INTO n,total FROM "FinancePosting" WHERE "journalId"=j.id;
 IF NOT j.sealed OR n<2 OR n>20 OR total<>0 THEN RAISE EXCEPTION 'unsealed or unbalanced journal' USING ERRCODE='23514'; END IF;
 IF (j.kind='reverse') IS DISTINCT FROM (j."reversalOfId" IS NOT NULL) THEN RAISE EXCEPTION 'invalid reversal reference' USING ERRCODE='23514'; END IF;
 IF j."reversalOfId" IS NOT NULL THEN
  SELECT * INTO original FROM "FinanceJournal" WHERE id=j."reversalOfId";
  IF NOT FOUND OR original."workspaceId"<>j."workspaceId" OR NOT original.sealed OR original."reversalOfId" IS NOT NULL OR original.kind='opening' OR original.date>j.date OR EXISTS(
   SELECT 1 FROM (SELECT "accountId","amountMinor"::numeric AS amount FROM "FinancePosting" WHERE "journalId"=j.id) a
   FULL JOIN (SELECT "accountId","amountMinor"::numeric AS amount FROM "FinancePosting" WHERE "journalId"=original.id) b USING ("accountId")
   WHERE a.amount IS NULL OR b.amount IS NULL OR a.amount+b.amount<>0
  ) THEN RAISE EXCEPTION 'invalid reversal postings' USING ERRCODE='23514'; END IF;
 END IF;
 IF EXISTS(SELECT 1 FROM "FinanceAccount" a JOIN "FinancePosting" p ON p."accountId"=a.id WHERE a."workspaceId"=j."workspaceId" GROUP BY a.id,a.kind HAVING sum(p."amountMinor")>9223372036854775807::numeric OR sum(p."amountMinor")<(-9223372036854775807::numeric-1) OR (a.kind IN ('WALLET','SAVINGS') AND sum(p."amountMinor")<0) OR (a.kind='LIABILITY' AND sum(p."amountMinor")>0))
 THEN RAISE EXCEPTION 'invalid account balance' USING ERRCODE='23514'; END IF;
 RETURN NULL;
END $$;
CREATE CONSTRAINT TRIGGER finance_journal_balanced AFTER INSERT ON "FinanceJournal" DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION oylik_journal_check();
CREATE FUNCTION oylik_legacy_guard() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE ws text;
BEGIN
 IF TG_OP='DELETE' THEN ws=OLD."workspaceId"; ELSE ws=NEW."workspaceId"; END IF;
 IF TG_OP='UPDATE' AND OLD."workspaceId"<>NEW."workspaceId" THEN RAISE EXCEPTION 'legacy workspace immutable' USING ERRCODE='23514'; END IF;
 PERFORM 1 FROM "Workspace" WHERE id=ws FOR UPDATE;
 IF EXISTS(SELECT 1 FROM "FinanceImport" WHERE "workspaceId"=ws) THEN RAISE EXCEPTION 'legacy workspace frozen' USING ERRCODE='23514'; END IF;
 IF TG_OP='DELETE' THEN RETURN OLD; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER finance_legacy_profile_guard BEFORE INSERT OR UPDATE OR DELETE ON "BudgetProfile" FOR EACH ROW EXECUTE FUNCTION oylik_legacy_guard();
CREATE TRIGGER finance_legacy_entry_guard BEFORE INSERT OR UPDATE OR DELETE ON "LedgerEntry" FOR EACH ROW EXECUTE FUNCTION oylik_legacy_guard();
CREATE TRIGGER finance_legacy_plan_guard BEFORE INSERT OR UPDATE OR DELETE ON "PlannedFlow" FOR EACH ROW EXECUTE FUNCTION oylik_legacy_guard();
CREATE TRIGGER finance_legacy_goal_guard BEFORE INSERT OR UPDATE OR DELETE ON "SavingsGoal" FOR EACH ROW EXECUTE FUNCTION oylik_legacy_guard();
COMMIT;
