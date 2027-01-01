import type { CookieOptions } from "@supabase/ssr";

export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
// Public by design: what it may do is decided by the access rules.
export const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

/** Scripts cannot read the admin's session, and the public page never gets it. */
export const sessionCookie: CookieOptions = {
  path: "/admin",
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
};

const SESSION_SECONDS = 60 * 60 * 12;

/**
 * Supabase's library keeps the session for over a year. Here it ends after 12
 * hours without use; every renewal, about once an hour, starts them again.
 */
export function shorten(options: CookieOptions): CookieOptions {
  // Zero deletes the cookie.
  return options.maxAge ? { ...options, maxAge: SESSION_SECONDS } : options;
}
