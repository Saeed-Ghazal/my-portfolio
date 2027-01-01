import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { createClient } from "./supabase/server";

/**
 * The signed-in administrator, or null for everybody else. The token is checked
 * by its signature, the session with Supabase, which also knows when it was
 * ended elsewhere, and the membership in the `admins` table.
 */
export const getAdmin = cache(async () => {
  const supabase = await createClient();
  const { data: token } = await supabase.auth.getClaims();
  if (!token) return null;

  const [
    { data: session, error: sessionError },
    { data: membership, error: lookupError },
  ] = await Promise.all([
    supabase.auth.getUser(),
    supabase.from("admins").select("user_id").maybeSingle(),
  ]);
  // A session that has ended is a 4xx answer. Anything else is an outage, which
  // the error page explains better than the sign-in form would.
  if (sessionError && !isRefusal(sessionError.status))
    throw new Error("Supabase could not check the session");
  const { user } = session;
  if (user && lookupError)
    throw new Error(
      `Supabase could not look up the admin: ${lookupError.code}`,
    );
  if (!user || membership?.user_id !== user.id) return null;

  return {
    supabase,
    user,
    hasSecondFactor: token.claims.aal === "aal2",
    /** The authenticator apps that were set up completely. */
    devices: (user.factors ?? []).filter(
      (factor) => factor.factor_type === "totp" && factor.status === "verified",
    ),
  };
});

function isRefusal(status?: number) {
  return status !== undefined && status >= 400 && status < 500;
}

/** For the second step of signing in only. Nothing else may use it. */
export async function requirePassword() {
  return (await getAdmin()) ?? redirect("/admin/login");
}

/**
 * Every admin page and every admin action starts with this: a live session, a
 * listed administrator, and the second factor.
 */
export async function requireAdmin() {
  const admin = await requirePassword();
  if (!admin.hasSecondFactor) redirect("/admin/mfa");
  return admin;
}
