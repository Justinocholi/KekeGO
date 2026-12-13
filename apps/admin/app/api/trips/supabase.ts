import { NextRequest, NextResponse } from "next/server";

function error(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

export async function supabaseTrips(
  request: NextRequest,
  body: Record<string, unknown>,
) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "");
  const publicKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !publicKey)
    return error("Supabase configuration is incomplete.", 503);
  const authorization = request.headers.get("authorization");
  if (!authorization?.startsWith("Bearer "))
    return error("Please sign in.", 401);

  // PostgREST verifies the session JWT. The RPC derives identity and role from it.
  const payload =
    body.action === "apply" && typeof body.plate === "string"
      ? { ...body, plate: body.plate.trim().toUpperCase() }
      : body;
  try {
    const result = await fetch(url + "/rest/v1/rpc/kekego_dispatch", {
      method: "POST",
      headers: {
        apikey: publicKey,
        authorization,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ payload }),
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(8000),
    });
    if (result.status === 401) return error("Please sign in again.", 401);
    if (!result.ok)
      return error(
        result.status === 404
          ? "The KekeGO database migration is missing."
          : "Trip storage is unavailable.",
        503,
      );
    const data = await result.json();
    return NextResponse.json(data, { status: data.error ? 409 : 200 });
  } catch {
    return error("Unable to reach Supabase. Please retry.", 503);
  }
}
