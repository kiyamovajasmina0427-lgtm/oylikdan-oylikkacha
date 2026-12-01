BEGIN;
ALTER TABLE "DemoPayment" ADD CONSTRAINT demo_payment_amount CHECK ("amountMinor">0 AND "amountMinor"<=100000000 AND "feeMinor">=0);
ALTER TABLE "DemoPayment" ADD CONSTRAINT demo_payment_state CHECK (
(status='QUOTED' AND "billerStatus"='NOT_STARTED' AND "settlementStatus"='NOT_STARTED') OR
(status='CANCELLED' AND "billerStatus"='NOT_STARTED' AND "settlementStatus"='NOT_STARTED') OR
(status='UNKNOWN' AND "billerStatus"='UNKNOWN' AND "settlementStatus"='PENDING') OR
(status='FAILED' AND "billerStatus"='FAILED' AND "settlementStatus"='NOT_STARTED') OR
(status='SUCCEEDED' AND "billerStatus"='CONFIRMED' AND "settlementStatus"='SETTLED') OR
(status='REFUNDED' AND "billerStatus"='REVERSED' AND "settlementStatus"='REFUNDED'));
ALTER TABLE "DemoPaymentJournal" ADD CONSTRAINT demo_payment_balanced CHECK ("customerMinor"::numeric+"clearingMinor"::numeric+"feeMinor"::numeric=0 AND phase IN ('CAPTURE','REFUND'));
CREATE TRIGGER demo_payment_journal_immutable BEFORE UPDATE OR DELETE ON "DemoPaymentJournal" FOR EACH ROW EXECUTE FUNCTION oylik_immutable();
CREATE FUNCTION oylik_demo_payment_guard() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF TG_OP='INSERT' THEN IF NEW.status<>'QUOTED' THEN RAISE EXCEPTION 'payment must start quoted' USING ERRCODE='23514'; END IF; RETURN NEW; END IF;
 IF TG_OP='DELETE' THEN RAISE EXCEPTION 'payment deletion forbidden' USING ERRCODE='23514'; END IF;
 IF (to_jsonb(NEW)-ARRAY['status','billerStatus','settlementStatus','updatedAt']) IS DISTINCT FROM (to_jsonb(OLD)-ARRAY['status','billerStatus','settlementStatus','updatedAt']) OR NOT (
 (OLD.status='QUOTED' AND NEW.status IN ('UNKNOWN','FAILED','SUCCEEDED','CANCELLED')) OR
 (OLD.status='UNKNOWN' AND NEW.status IN ('FAILED','SUCCEEDED')) OR
 (OLD.status='SUCCEEDED' AND NEW.status='REFUNDED')
 ) THEN RAISE EXCEPTION 'invalid payment transition' USING ERRCODE='23514'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER demo_payment_guard BEFORE INSERT OR UPDATE OR DELETE ON "DemoPayment" FOR EACH ROW EXECUTE FUNCTION oylik_demo_payment_guard();
CREATE FUNCTION oylik_demo_payment_check() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE p "DemoPayment"%ROWTYPE; captures int; refunds int;
BEGIN
 IF TG_TABLE_NAME='DemoPayment' THEN SELECT * INTO p FROM "DemoPayment" WHERE id=NEW.id;
 ELSE SELECT * INTO p FROM "DemoPayment" WHERE id=NEW."paymentId"; END IF;
 SELECT count(*) FILTER (WHERE phase='CAPTURE'),count(*) FILTER (WHERE phase='REFUND') INTO captures,refunds FROM "DemoPaymentJournal" WHERE "paymentId"=p.id;
 IF captures<>(CASE WHEN p.status IN ('SUCCEEDED','REFUNDED') THEN 1 ELSE 0 END) OR refunds<>(CASE WHEN p.status='REFUNDED' THEN 1 ELSE 0 END) OR EXISTS(
 SELECT 1 FROM "DemoPaymentJournal" j WHERE j."paymentId"=p.id AND (
 j."clearingMinor"<>CASE WHEN j.phase='CAPTURE' THEN p."amountMinor" ELSE -p."amountMinor" END OR
 j."feeMinor"<>CASE WHEN j.phase='CAPTURE' THEN p."feeMinor" ELSE -p."feeMinor" END))
 THEN RAISE EXCEPTION 'payment journal mismatch' USING ERRCODE='23514'; END IF;
 RETURN NULL;
END $$;
CREATE CONSTRAINT TRIGGER demo_payment_check AFTER INSERT OR UPDATE ON "DemoPayment" DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION oylik_demo_payment_check();
CREATE CONSTRAINT TRIGGER demo_payment_event_check AFTER INSERT ON "DemoPaymentJournal" DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION oylik_demo_payment_check();
ALTER TABLE "DemoWebhookReceipt" ADD CONSTRAINT demo_webhook_outcome CHECK (outcome IN ('SUCCEEDED','FAILED'));
CREATE UNIQUE INDEX demo_webhook_one_final ON "DemoWebhookReceipt" ("paymentId");
CREATE FUNCTION oylik_webhook_check() RETURNS trigger LANGUAGE plpgsql AS $oylik_webhook$
DECLARE p "DemoPayment"%ROWTYPE;
BEGIN
 SELECT * INTO p FROM "DemoPayment" WHERE id=NEW."paymentId";
 IF NOT FOUND OR (NEW.outcome='SUCCEEDED' AND (p.scenario<>'UNKNOWN_SUCCESS' OR p.status NOT IN ('SUCCEEDED','REFUNDED'))) OR (NEW.outcome='FAILED' AND (p.scenario<>'UNKNOWN_FAIL' OR p.status<>'FAILED')) THEN RAISE EXCEPTION 'webhook outcome mismatch' USING ERRCODE='23514'; END IF;
 RETURN NULL;
END $oylik_webhook$;
CREATE CONSTRAINT TRIGGER demo_webhook_consistency AFTER INSERT ON "DemoWebhookReceipt" DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION oylik_webhook_check();
CREATE TRIGGER demo_webhook_immutable BEFORE UPDATE OR DELETE ON "DemoWebhookReceipt" FOR EACH ROW EXECUTE FUNCTION oylik_immutable();
ALTER TABLE "DemoSubscription" ADD CONSTRAINT demo_subscription_plan CHECK (plan IN ('FREE','PREMIUM_DEMO'));
ALTER TABLE "DemoHelpRequest" ADD CONSTRAINT demo_help_state CHECK ("amountMinor">0 AND "amountMinor"<=100000000 AND (("status"='OPEN' AND "closedAt" IS NULL) OR ("status"='CLOSED' AND "closedAt" IS NOT NULL)));
COMMIT;
