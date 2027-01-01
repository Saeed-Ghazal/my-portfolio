"use server";

import { createClient as createPlainClient } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import { requireAdmin, requirePassword } from "@/lib/auth";
import { supabaseKey, supabaseUrl } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

export type FormState = { error?: string; done?: string };
export type SetupState = FormState & {
  setup?: { factorId: string; qrCode: string; secret: string };
};

const UNAVAILABLE =
  "The database could not be reached. Please try again in a few minutes.";
const TOO_MANY = "Too many attempts. Wait a few minutes and try again.";
const WRONG_PASSWORD = "The current password is not right.";
const WRONG_CODE = "That code is not right. Use the newest one in the app.";

function text(form: FormData, field: string, limit: number) {
  const value = form.get(field);
  return typeof value === "string" && value.length <= limit ? value.trim() : "";
}

/** Codes are often shown, and typed, as 123 456. */
function readCode(form: FormData) {
  const code = text(form, "code", 20).replace(/\s/g, "");
  return /^\d{6}$/.test(code) ? code : null;
}

/** The first step. Its answer never tells whether an account exists. */
export async function signIn(_: FormState, form: FormData): Promise<FormState> {
  const refused = { error: "Wrong email or password." };
  const email = text(form, "email", 254);
  const password = form.get("password");
  if (!email || typeof password !== "string" || !password) return refused;
  if (password.length > 200) return refused;

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });
  if (error?.status === 429) return { error: TOO_MANY };
  // Supabase answers every refused sign-in with a 4xx status.
  if (error)
    return error.status && error.status < 500
      ? refused
      : { error: UNAVAILABLE };

  const { data: membership, error: lookupError } = await supabase
    .from("admins")
    .select("user_id")
    .maybeSingle();
  if (membership?.user_id !== data.user.id) {
    await supabase.auth.signOut({ scope: "local" });
    return lookupError ? { error: UNAVAILABLE } : refused;
  }
  redirect("/admin/mfa");
}

/** The second step of every sign-in: a code from any of the admin's devices. */
export async function confirmCode(
  _: FormState,
  form: FormData,
): Promise<FormState> {
  const { supabase, devices } = await requirePassword();
  const code = readCode(form);
  if (!code) return { error: "Enter the 6 digits from the app." };

  for (const device of devices) {
    const { error } = await supabase.auth.mfa.challengeAndVerify({
      factorId: device.id,
      code,
    });
    if (!error) redirect("/admin");
    if (error.status === 429) return { error: TOO_MANY };
    if (!error.status || error.status >= 500) return { error: UNAVAILABLE };
  }
  return { error: WRONG_CODE };
}

/**
 * Starts adding an authenticator app. The first one follows the password; any
 * further one needs a session that already passed the second factor.
 */
export async function startSetup(
  _: SetupState,
  form: FormData,
): Promise<SetupState> {
  const { supabase, user, devices, hasSecondFactor } = await requirePassword();
  if (devices.length > 0 && !hasSecondFactor) redirect("/admin/mfa");

  const name = text(form, "name", 40);
  if (!name) return { error: "Give the device a name." };
  if (devices.some((device) => device.friendly_name === name))
    return { error: "You already have a device with that name." };

  // Left over from a setup that was not finished.
  for (const factor of user.factors ?? [])
    if (factor.status === "unverified")
      await supabase.auth.mfa.unenroll({ factorId: factor.id });

  const { data, error } = await supabase.auth.mfa.enroll({
    factorType: "totp",
    friendlyName: name,
    issuer: "Portfolio admin",
  });
  if (error) return { error: UNAVAILABLE };
  return {
    setup: {
      factorId: data.id,
      qrCode: data.totp.qr_code,
      secret: data.totp.secret,
    },
  };
}

export async function finishSetup(
  _: FormState,
  form: FormData,
): Promise<FormState> {
  const { supabase, user, devices, hasSecondFactor } = await requirePassword();
  if (devices.length > 0 && !hasSecondFactor) redirect("/admin/mfa");

  const code = readCode(form);
  if (!code) return { error: "Enter the 6 digits from the app." };
  const factorId = text(form, "factorId", 64);
  const pending = user.factors?.find((factor) => factor.id === factorId);
  if (pending?.status !== "unverified")
    return { error: "This setup has expired. Start again." };

  const { error } = await supabase.auth.mfa.challengeAndVerify({
    factorId,
    code,
  });
  if (error?.status === 429) return { error: TOO_MANY };
  if (error)
    return {
      error: error.status && error.status < 500 ? WRONG_CODE : UNAVAILABLE,
    };
  redirect("/admin/mfa");
}

/** The last device cannot be removed: it would leave a password alone. */
export async function removeDevice(
  _: FormState,
  form: FormData,
): Promise<FormState> {
  const { supabase, devices } = await requireAdmin();
  const factorId = text(form, "factorId", 64);
  if (!devices.some((device) => device.id === factorId))
    return { error: "That device is no longer there." };
  if (devices.length < 2)
    return { error: "Add another device before you remove this one." };

  const { error } = await supabase.auth.mfa.unenroll({ factorId });
  if (error) return { error: UNAVAILABLE };
  // Ends the sessions, among them one that used the removed device.
  await signOut();
  return {};
}

/** Needs the current password too, in case the browser was left open. */
export async function changePassword(
  _: FormState,
  form: FormData,
): Promise<FormState> {
  const { supabase, user } = await requireAdmin();
  const [current, next, repeated] = ["current", "next", "repeated"].map(
    (field) => String(form.get(field) ?? ""),
  );
  if (!current || current.length > 200) return { error: WRONG_PASSWORD };
  if (next.length < 12)
    return { error: "Use at least 12 characters for the new password." };
  // Supabase stores no more than this.
  if (Buffer.byteLength(next) > 72)
    return {
      error: "The new password is too long. Use at most 72 characters.",
    };
  if (next !== repeated)
    return { error: "The two new passwords are not the same." };
  if (next === current)
    return { error: "Choose a password that differs from the current one." };

  // Signing in is how Supabase checks a password. This session ends right away
  // and never passes the second factor.
  const check = createPlainClient(supabaseUrl!, supabaseKey!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { error: refusal } = await check.auth.signInWithPassword({
    email: user.email!,
    password: current,
  });
  if (refusal?.status === 429) return { error: TOO_MANY };
  if (refusal)
    return {
      error:
        refusal.status && refusal.status < 500 ? WRONG_PASSWORD : UNAVAILABLE,
    };
  await check.auth.signOut({ scope: "local" });

  const { error } = await supabase.auth.updateUser({
    password: next,
    current_password: current,
  });
  if (error?.code === "weak_password")
    return {
      error:
        "Supabase finds this password too easy to guess. Choose another one.",
    };
  if (error?.status === 429) return { error: TOO_MANY };
  if (error) {
    console.error("Changing the password failed:", error.code);
    return { error: "The password was not changed. Please try again." };
  }
  const { error: stillOpen } = await supabase.auth.signOut({ scope: "others" });
  return {
    done: stillOpen
      ? "Your password is changed. Sign out and in again, to end the sessions on other devices."
      : "Your password is changed. Every other device was signed out.",
  };
}

/** Ends the admin's sessions on every device. */
export async function signOut() {
  const supabase = await createClient();
  const { error } = await supabase.auth.signOut();
  // Supabase could not be reached: forget the session here at least.
  if (error) await supabase.auth.signOut({ scope: "local" });
  redirect("/admin/login");
}
