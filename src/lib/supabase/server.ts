import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { sessionCookie, shorten, supabaseKey, supabaseUrl } from "./config";

/** Acts as the signed-in user, so the database's access rules always apply. */
export async function createClient() {
  if (!supabaseUrl || !supabaseKey) throw new Error("Supabase is not set up");
  // Checking a session needs the current time, which belongs to a real request.
  await connection();
  const store = await cookies();

  return createServerClient(supabaseUrl, supabaseKey, {
    cookieOptions: sessionCookie,
    cookies: {
      getAll: () => store.getAll(),
      setAll(changes) {
        try {
          for (const { name, value, options } of changes)
            store.set(name, value, shorten(options));
        } catch {
          // A page cannot set cookies. The proxy has renewed the session.
        }
      },
    },
  });
}
