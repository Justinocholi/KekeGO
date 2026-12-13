// Run with Node 24 from a checkout, without a database or credentials.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { zones } from "../apps/admin/src/lib/trips.ts";

const sql = readFileSync(
  new URL("../supabase/migrations/20261213000100_kekego.sql", import.meta.url),
  "utf8",
);
const branches = sql.matchAll(/when '([^']+)' then jsonb_build_array\(([^)]*)\)/g);
const dispatch = Object.fromEntries(
  Array.from(branches, ([, name, list]) => [
    name,
    Array.from(list.matchAll(/'((?:[^']|'')*)'/g), ([, stop]) =>
      stop.replaceAll("''", "'"),
    ),
  ]),
);
assert.equal(Object.keys(dispatch).length, zones.length);
for (const { name, stops } of zones) {
  assert.ok(stops.length >= 2, name);
  assert.equal(new Set(stops).size, stops.length, name);
  assert.deepEqual(dispatch[name], stops, name);
}
assert.ok(dispatch.Karu.includes("Mararaba Market"));
assert.ok(dispatch["Karu FCT"].includes("Karu Market"));
console.log(`Booking and Supabase agree on all ${zones.length} areas.`);
