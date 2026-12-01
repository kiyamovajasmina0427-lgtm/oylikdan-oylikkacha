// Read-only catalog inspection. No schema modifications or secret output.
export async function inspectPreviewDatabase(prisma){
 return prisma.$transaction(async tx=>{
  await tx.$executeRaw`SET TRANSACTION READ ONLY`;
  const [identity]=await tx.$queryRaw`SELECT current_database() AS database, current_schema() AS schema, COALESCE((SELECT ssl FROM pg_stat_ssl WHERE pid=pg_backend_pid()),false) AS tls`;
  const tables=await tx.$queryRaw`SELECT tablename AS name FROM pg_catalog.pg_tables WHERE schemaname='public'`;
  const constraints=await tx.$queryRaw`SELECT t.relname || '.' || c.conname AS name FROM pg_catalog.pg_constraint c JOIN pg_catalog.pg_namespace n ON n.oid=c.connamespace JOIN pg_catalog.pg_class t ON t.oid=c.conrelid JOIN pg_catalog.pg_namespace tn ON tn.oid=t.relnamespace WHERE n.nspname='public' AND tn.nspname='public' AND c.convalidated AND c.contype='c'`;
  const triggers=await tx.$queryRaw`SELECT c.relname || '.' || t.tgname || '.' || fn.nspname || '.' || p.proname || '.' || CASE WHEN t.tgdeferrable AND t.tginitdeferred THEN 'deferred' WHEN NOT t.tgdeferrable AND NOT t.tginitdeferred THEN 'immediate' ELSE 'unexpected' END AS name FROM pg_catalog.pg_trigger t JOIN pg_catalog.pg_class c ON c.oid=t.tgrelid JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace JOIN pg_catalog.pg_proc p ON p.oid=t.tgfoid JOIN pg_catalog.pg_namespace fn ON fn.oid=p.pronamespace WHERE n.nspname='public' AND NOT t.tgisinternal AND t.tgenabled IN ('O','A')`;
  const indexes=await tx.$queryRaw`SELECT t.relname || '.' || i.relname || '.' || a.attname AS name FROM pg_catalog.pg_index x JOIN pg_catalog.pg_class t ON t.oid=x.indrelid JOIN pg_catalog.pg_namespace n ON n.oid=t.relnamespace JOIN pg_catalog.pg_class i ON i.oid=x.indexrelid JOIN pg_catalog.pg_attribute a ON a.attrelid=t.oid AND a.attnum=x.indkey[0] WHERE n.nspname='public' AND x.indisunique AND x.indisvalid AND x.indisready AND x.indislive AND x.indnkeyatts=1 AND x.indnatts=1 AND x.indpred IS NULL AND x.indexprs IS NULL`;
  return {...identity,tables:tables.map(r=>r.name),constraints:constraints.map(r=>r.name),triggers:triggers.map(r=>r.name),indexes:indexes.map(r=>r.name)}
 },{timeout:10000})
}
