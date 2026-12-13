import { supabaseTrips } from "./supabase";
import { NextRequest, NextResponse } from "next/server";
import { randomInt, randomUUID, createHash } from "node:crypto";
import {
  createClient,
  type Client,
  type InValue,
  type Transaction,
} from "@libsql/client";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { fare, zones } from "../../../src/lib/trips";

export const dynamic = "force-dynamic";
type Driver = {
  name: string;
  phone: string;
  plate: string;
  zone: string;
  code: string;
};
const fingerprint = (value: string) =>
  createHash("sha256").update(value).digest("hex");
let connection: Promise<Client> | undefined;
async function database() {
  const url = process.env.TURSO_DATABASE_URL;
  const dir = process.env.KEKE_DATA_DIR || join(process.cwd(), ".keke-data");
  if (!url) mkdirSync(dir, { recursive: true, mode: 0o700 });
  const client = createClient(
    url
      ? { url, authToken: process.env.TURSO_AUTH_TOKEN }
      : { url: "file:" + join(dir, "rides.sqlite") },
  );
  await client.executeMultiple(` CREATE TABLE IF NOT EXISTS rides (
 id TEXT PRIMARY KEY,rider TEXT,driver TEXT,zone TEXT,pickup TEXT,destination TEXT,
 riderName TEXT,riderPhone TEXT,driverName TEXT,driverPhone TEXT,plate TEXT,
 price INTEGER,created INTEGER,status TEXT,pin TEXT, attempts INTEGER DEFAULT 0);
 CREATE UNIQUE INDEX IF NOT EXISTS active_rider ON rides(rider) WHERE status IN ('waiting','accepted','arrived','riding');
 CREATE UNIQUE INDEX IF NOT EXISTS active_driver ON rides(driver) WHERE status IN ('accepted','arrived','riding');`);
  return client;
}
const failure = (error: string, status = 400) =>
  NextResponse.json({ error }, { status });
const active = "status IN ('waiting','accepted','arrived','riding')";
const summary = "id,zone,pickup,destination,price,created,status";
export async function POST(req: NextRequest) {
  if (
    req.headers.get("content-type") !== "application/json" ||
    req.headers.get("sec-fetch-site") === "cross-site"
  )
    return failure("Invalid request", 403);
  const body = await req.json().catch(() => null);
  if (!body || typeof body.action !== "string")
    return failure("Invalid request");
  if (
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  )
    return supabaseTrips(req, body);
  const { action, id, zone, pickup, destination } = body;
  const drivers: Driver[] = JSON.parse(process.env.KEKE_DRIVERS || "[]");
  const driving = body.mode === "driver";
  const token = req.cookies.get("keke-rider")?.value || randomUUID();
  const rider = fingerprint(token);
  const session = req.cookies.get("keke-driver")?.value;
  const profile = drivers.find(
    (d) =>
      d.code &&
      (action === "signin"
        ? d.code === body.code
        : fingerprint(d.code) === session),
  );
  if (action === "signin" && !profile)
    return failure("Check your driver access code with your dispatcher.", 403);
  const driver = profile ? fingerprint(profile.plate) : "";
  if (
    process.env.VERCEL &&
    (!process.env.TURSO_DATABASE_URL || !process.env.TURSO_AUTH_TOKEN)
  ) {
    return failure(
      "Ride booking is unavailable until the trip database is connected.",
      503,
    );
  }
  let db: Transaction | undefined;
  try {
    connection ??= database().catch((error) => {
      connection = undefined;
      throw error;
    });
    const client = await connection;
    const tx = await client.transaction("write");
    db = tx;
    const run = (sql: string, ...args: InValue[]) => tx.execute({ sql, args });
    const rows = async (sql: string, ...args: InValue[]) =>
      (await run(sql, ...args)).rows;
    await run(
      "UPDATE rides SET status='expired' WHERE status='waiting' AND created<?",
      Date.now() - 900000,
    );
    const owner = driving ? "driver" : "rider";
    const key = driving ? driver : rider;
    const [trip] = await rows(
      `SELECT * FROM rides WHERE ${owner}=? AND ${active}`,
      key,
    );
    if (driving && !profile && action !== "refresh" && action !== "signout")
      return failure("Sign in again.", 403);
    if (action === "request" && !driving) {
      const area = zones.find((z) => z.name === zone);
      if (
        !area?.stops.includes(pickup) ||
        !area.stops.includes(destination) ||
        pickup === destination
      )
        return failure("Choose two different stops in one area.");
      if (
        typeof body.name !== "string" ||
        !body.name.trim() ||
        body.name.length > 50 ||
        typeof body.phone !== "string" ||
        !/^0[789]\d{9}$/.test(body.phone)
      )
        return failure("Enter your name and 11-digit Nigerian phone number.");
      if (trip) return failure("You have an active trip.", 409);
      await run(
        "INSERT INTO rides (id,rider,zone,pickup,destination,riderName,riderPhone,price,created,status,pin) VALUES(?,?,?,?,?,?,?,?,?,'waiting',?)",
        randomUUID(),
        rider,
        zone,
        pickup,
        destination,
        body.name.trim(),
        body.phone,
        fare,
        Date.now(),
        String(randomInt(1000, 10000)),
      );
    } else if (action === "accept" && driving && profile) {
      if (
        trip ||
        typeof id !== "string" ||
        !(
          await run(
            "UPDATE rides SET driver=?,driverName=?,driverPhone=?,plate=?,status='accepted' WHERE id=? AND status='waiting' AND zone=? AND rider<>?",
            driver,
            profile.name,
            profile.phone,
            profile.plate,
            id,
            profile.zone,
            rider,
          )
        ).rowsAffected
      )
        return failure("This request is no longer available.", 409);
    } else if (!["refresh", "signin", "signout"].includes(action)) {
      if (!trip || trip.id !== id)
        return failure("Trip has changed. Please refresh.", 409);
      const next =
        action === "cancel" && trip.status !== "riding"
          ? "cancelled"
          : driving && action === "arrive" && trip.status === "accepted"
            ? "arrived"
            : driving && action === "start" && trip.status === "arrived"
              ? "riding"
              : driving && action === "finish" && trip.status === "riding"
                ? "completed"
                : null;
      if (!next) return failure("Action unavailable.", 409);
      if (
        next === "riding" &&
        (trip.pin !== body.pin || Number(trip.attempts) >= 5)
      ) {
        await run("UPDATE rides SET attempts=attempts+1 WHERE id=?", id);
        await tx.commit();
        return failure(
          Number(trip.attempts) >= 4
            ? "Too many attempts. Cancel and rebook."
            : "Incorrect pickup PIN.",
        );
      }
      await run("UPDATE rides SET status=? WHERE id=?", next, id);
    }
    const contact = driving
      ? "riderName,riderPhone"
      : "driverName,driverPhone,plate,pin";
    const signedOut = driving && (!profile || action === "signout");
    const [activeTrip] = signedOut
      ? []
      : await rows(
          `SELECT ${summary},${contact} FROM rides WHERE ${owner}=? AND ${active}`,
          key,
        );
    const data = signedOut
      ? { history: [], offers: [] }
      : {
          driver:
            driving && profile
              ? { name: profile.name, plate: profile.plate, zone: profile.zone }
              : undefined,
          active: activeTrip,
          history: await rows(
            `SELECT ${summary} FROM rides WHERE ${owner}=? AND NOT (${active}) ORDER BY created DESC LIMIT 25`,
            key,
          ),
          offers:
            driving && profile && body.online && !activeTrip
              ? await rows(
                  `SELECT ${summary} FROM rides WHERE zone=? AND status='waiting' AND rider<>? ORDER BY created LIMIT 25`,
                  profile.zone,
                  rider,
                )
              : [],
        };
    await tx.commit();
    const res = NextResponse.json(data);
    const opts = {
      httpOnly: true,
      sameSite: "lax" as const,
      path: "/",
      secure: req.nextUrl.protocol === "https:",
    };
    if (!req.cookies.has("keke-rider"))
      res.cookies.set("keke-rider", token, { ...opts, maxAge: 31536000 });
    if (action === "signin" && profile)
      res.cookies.set("keke-driver", fingerprint(profile.code), {
        ...opts,
        maxAge: 43200,
      });
    if (action === "signout") res.cookies.delete("keke-driver");
    return res;
  } catch (error) {
    console.error(
      "Trip storage error",
      error instanceof Error ? error.name : "unknown",
    );
    return failure(
      "Trip storage is temporarily unavailable. Please retry.",
      503,
    );
  } finally {
    if (db && !db.closed) await db.rollback();
  }
}
