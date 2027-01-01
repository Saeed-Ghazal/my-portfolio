import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import {
  sessionCookie,
  shorten,
  supabaseKey,
  supabaseUrl,
} from "@/lib/supabase/config";

/**
 * Renews the admin's session, which pages cannot do, and sends people to the
 * step they are missing. It is a convenience: requireAdmin() is what protects
 * the pages and the actions.
 */
export async function proxy(request: NextRequest) {
  if (!supabaseUrl || !supabaseKey)
    return new NextResponse("Not found", { status: 404 });

  let response = NextResponse.next({ request });
  const supabase = createServerClient(supabaseUrl, supabaseKey, {
    cookieOptions: sessionCookie,
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(changes, headers) {
        for (const { name, value } of changes) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of changes)
          response.cookies.set(name, value, shorten(options));
        for (const [name, value] of Object.entries(headers))
          response.headers.set(name, value);
      },
    },
  });
  const { data: token } = await supabase.auth.getClaims();

  const step = missingStep(request.nextUrl.pathname, token?.claims.aal);
  // Actions answer for themselves, with a redirect that the page understands.
  if (!step || request.method === "POST") return response;

  const redirect = NextResponse.redirect(new URL(step, request.url));
  for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
  redirect.headers.set("Cache-Control", "private, no-store");
  return redirect;
}

function missingStep(path: string, level?: string) {
  if (path === "/admin/login") return null;
  if (!level) return "/admin/login";
  if (path === "/admin/mfa" || level === "aal2") return null;
  return "/admin/mfa";
}

export const config = { matcher: ["/admin", "/admin/:path*"] };
