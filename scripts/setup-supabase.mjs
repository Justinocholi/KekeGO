// One-time operator command. The web app never needs a management token.
import { readFile } from "node:fs/promises";

const { NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, SUPABASE_ACCESS_TOKEN } = process.env;
const project = /^https:\/\/([a-z0-9]+)\.supabase\.co\/?$/.exec(NEXT_PUBLIC_SUPABASE_URL ?? "")?.[1];

async function query(sql) {
  const response = await fetch(`https://api.supabase.com/v1/projects/${project}/database/query`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${SUPABASE_ACCESS_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ query: sql }),
    redirect: "error",
    signal: AbortSignal.timeout(60000),
  });
  if (!response.ok) throw new Error(`Supabase database query failed (HTTP ${response.status}).`);
  return response;
}

async function setup() {
  if (!project || !NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
    throw new Error("Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY for the target project.");
  }
  if (!SUPABASE_ACCESS_TOKEN) {
    throw new Error("Set SUPABASE_ACCESS_TOKEN in the operator environment to apply the migration.");
  }
  const auth = await fetch(`https://${project}.supabase.co/auth/v1/settings`, {
    headers: { apikey: NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY },
    redirect: "error",
    signal: AbortSignal.timeout(10000),
  });
  if (!auth.ok) throw new Error(`Supabase Auth rejected the project settings (HTTP ${auth.status}).`);

  const migration = new URL("../supabase/migrations/20261213000100_kekego.sql", import.meta.url);
  await query(await readFile(migration, "utf8"));
  const result = await query(`
    select
      (select count(*) = 2 from pg_class
        where oid in ('public.kekego_drivers'::regclass, 'public.kekego_trips'::regclass)
        and relrowsecurity) as rls_enabled,
      has_function_privilege('authenticated','public.kekego_dispatch(jsonb)','execute') as signed_in_access,
      not has_function_privilege('anon','public.kekego_dispatch(jsonb)','execute') as anonymous_blocked,
      not has_table_privilege('authenticated','public.kekego_trips','select') as private_trips,
      not has_table_privilege('authenticated','public.kekego_drivers','select') as private_drivers
  `);
  const [checks] = await result.json();
  if (!checks || Object.keys(checks).length !== 5 || !Object.values(checks).every(value => value === true)) {
    throw new Error("KekeGO schema or permissions failed verification.");
  }
  console.log("Supabase Auth, booking tables, row-level security and dispatch permissions verified.");
}

setup().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
