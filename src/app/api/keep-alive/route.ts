import { timingSafeEqual } from "node:crypto";
import { supabaseKey, supabaseUrl } from "@/lib/supabase/config";

const tables = [
  "profile",
  "projects",
  "certificates",
  "skills",
  "social_links",
];

function isVercel(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const sent = Buffer.from(request.headers.get("authorization") ?? "");
  const right = Buffer.from(`Bearer ${secret}`);
  return sent.length === right.length && timingSafeEqual(sent, right);
}

/**
 * Supabase pauses a free project after a week with little use, and the page
 * asks it nothing while nobody visits. Vercel calls this once a day (see
 * vercel.json), and it reads every list of the content from the database.
 */
export async function GET(request: Request) {
  const answer = (status: number) =>
    Response.json(
      { ok: status === 200 },
      { status, headers: { "Cache-Control": "no-store" } },
    );
  if (!isVercel(request)) return answer(401);
  if (!supabaseUrl || !supabaseKey) return answer(503);

  const key = supabaseKey;
  const results = await Promise.all(
    tables.map(async (table) => {
      try {
        const response = await fetch(
          `${supabaseUrl}/rest/v1/${table}?select=id&limit=1`,
          {
            headers: { apikey: key },
            cache: "no-store",
            signal: AbortSignal.timeout(20000),
          },
        );
        return response.ok;
      } catch {
        return false;
      }
    }),
  );
  if (results.every(Boolean)) return answer(200);
  console.error("The daily visit to Supabase failed");
  return answer(502);
}
