// Read-only catalog inspection. No schema modifications or secret output.
export async function inspectPreviewDatabase(prisma){
 return prisma.$transaction(async tx=>{
  await tx.$executeRaw`SET TRANSACTION READ ONLY`;
  const [identity]=await tx.$queryRaw`SELECT current_database() AS database, current_schema() AS schema, COALESCE((SELECT ssl FROM pg_stat_ssl WHERE pid=pg_backend_pid()),false) AS tls`;
  const tables=await tx.$queryRaw`SELECT tablename AS name FROM pg_catalog.pg_tables WHERE schemaname='public'`;
  const constraints=await tx.$queryRaw`SELECT c.conname AS name FROM pg_catalog.pg_constraint c JOIN pg_catalog.pg_namespace n ON n.oid=c.connamespace WHERE n.nspname='public' AND c.convalidated`;
  const triggers=await tx.$queryRaw`SELECT t.tgname AS name FROM pg_catalog.pg_trigger t JOIN pg_catalog.pg_class c ON c.oid=t.tgrelid JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND NOT t.tgisinternal AND t.tgenabled IN ('O','A')`;
  return {...identity,tables:tables.map(r=>r.name),constraints:constraints.map(r=>r.name),triggers:triggers.map(r=>r.name)}
 },{timeout:10000})
}
