"use client";
import { createClient } from "@supabase/supabase-js";
import { useEffect, useState } from "react";
import { zones, type Dashboard } from "../src/lib/trips";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
export const auth = url && key ? createClient(url, key).auth : null;

export function useAccount() {
  const [account, setAccount] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    if (!auth) return;
    const { data } = auth.onAuthStateChange((_, session) =>
      setAccount(session?.user.id ?? null),
    );
    return () => data.subscription.unsubscribe();
  }, []);
  return account;
}

export function Login() {
  const [register, setRegister] = useState(false);
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  return (
    <>
      <h1>{register ? "Create account" : "Sign in"}</h1>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (!auth || pending) return;
          const form = new FormData(e.currentTarget);
          const credentials = {
            email: String(form.get("email")).trim(),
            password: String(form.get("password")),
          };
          setPending(true);
          setMessage("");
          try {
            const { data, error } = register
              ? await auth.signUp({
                  ...credentials,
                  options: {
                    emailRedirectTo:
                      window.location.origin + window.location.pathname,
                  },
                })
              : await auth.signInWithPassword(credentials);
            if (error) setMessage(error.message);
            else if (!data.session)
              setMessage(
                "Check your email to confirm your account, then sign in.",
              );
          } catch {
            setMessage("Unable to connect. Please retry.");
          } finally {
            setPending(false);
          }
        }}
      >
        <input
          type="email"
          name="email"
          placeholder="Email address"
          autoComplete="email"
          required
        />
        <input
          type="password"
          name="password"
          placeholder="Password"
          autoComplete={register ? "new-password" : "current-password"}
          minLength={register ? 8 : 1}
          required
        />
        <button className="go" disabled={pending}>
          {register ? "Create account" : "Sign in"}
        </button>
      </form>
      <button
        onClick={() => {
          setRegister(!register);
          setMessage("");
        }}
      >
        {register
          ? "Already registered? Sign in"
          : "New to KekeGO? Create account"}
      </button>
      {message && <p role="status">{message}</p>}
    </>
  );
}

export function DriverApplication({
  approval,
  send,
  busy,
}: {
  approval: Dashboard["approval"];
  send: (action: string, fields: Record<string, unknown>) => void;
  busy: boolean;
}) {
  if (approval === "pending")
    return (
      <>
        <h1>Application received</h1>
        <p>Your driver details are awaiting approval.</p>
      </>
    );
  return (
    <>
      <h1>Apply to drive</h1>
      {approval === "rejected" && (
        <p>Application declined. Check your details before applying again.</p>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          send("apply", Object.fromEntries(new FormData(e.currentTarget)));
        }}
      >
        <input name="name" required placeholder="Full name" maxLength={50} />
        <input
          name="phone"
          required
          type="tel"
          pattern="0[789][0-9]{9}"
          placeholder="Phone number"
        />
        <input
          name="plate"
          required
          placeholder="Vehicle plate"
          maxLength={16}
        />
        <label>
          Service area{" "}
          <select name="zone">
            {zones.map((z) => (
              <option key={z.name} value={z.name}>
                {z.name}, {z.region}
              </option>
            ))}
          </select>
        </label>
        <button className="go" disabled={busy}>
          Submit application
        </button>
      </form>
    </>
  );
}
