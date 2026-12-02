-- Run explicitly after fresh bootstrap and after manually creating oylik_app LOGIN
-- with a distinct password, NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION.
BEGIN;
DO $$ BEGIN
 IF current_database()<>'oylik_device_test' OR current_user<>'oylik_bootstrap' THEN RAISE EXCEPTION 'Wrong database/owner'; END IF;
 IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='oylik_app' AND rolcanlogin AND NOT rolsuper AND NOT rolcreatedb AND NOT rolcreaterole AND NOT rolreplication AND NOT rolbypassrls) THEN RAISE EXCEPTION 'Restricted runtime role required'; END IF;
END $$;
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
REVOKE ALL ON DATABASE oylik_device_test FROM PUBLIC;
GRANT CONNECT ON DATABASE oylik_device_test TO oylik_app;
GRANT USAGE ON SCHEMA public TO oylik_app;
GRANT SELECT,INSERT,UPDATE,DELETE ON ALL TABLES IN SCHEMA public TO oylik_app;
GRANT USAGE,SELECT ON ALL SEQUENCES IN SCHEMA public TO oylik_app;
COMMIT;
