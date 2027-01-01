import Link from "next/link";
import { requireAdmin } from "@/lib/auth";

export const instant = false;

export default async function OverviewPage() {
  const { supabase, devices } = await requireAdmin();

  const count = (table: string) =>
    supabase.from(table).select("*", { count: "exact", head: true });
  const counts = [
    {
      label: "Published projects",
      query: count("projects").is("is_published", true),
    },
    {
      label: "Published certificates",
      query: count("certificates").is("is_published", true),
    },
    {
      label: "Published skills",
      query: count("skills").is("is_published", true),
    },
    {
      label: "Active social links",
      query: count("social_links").is("is_active", true),
    },
    { label: "Messages", query: count("messages") },
    { label: "Unread messages", query: count("messages").is("is_read", false) },
  ];
  const results = await Promise.all(
    counts.map(async ({ label, query }) => {
      const { count: total, error } = await query;
      if (error) console.error(`Counting "${label}" failed:`, error.code);
      return { label, total: error ? null : total };
    }),
  );

  return (
    <>
      <h1 className="text-4xl font-bold tracking-tight">Overview</h1>
      <p className="mt-3 text-muted">
        What the site holds. These are not visitor numbers.
      </p>
      {devices.length === 1 && (
        <p className="mt-6 rounded-2xl border border-line bg-surface p-5">
          Only one device can sign you in.{" "}
          <Link
            href="/admin/mfa"
            className="font-semibold text-accent-text underline underline-offset-4"
          >
            Connect a second one
          </Link>{" "}
          so that losing it does not lock you out.
        </p>
      )}
      <dl className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-3">
        {results.map(({ label, total }) => (
          <div
            key={label}
            className="flex flex-col-reverse justify-end rounded-3xl border border-line bg-surface p-5 sm:p-6"
          >
            <dt className="mt-1 text-muted">{label}</dt>
            <dd className="text-4xl font-bold tabular-nums">
              {total ?? (
                <span className="text-lg font-semibold text-error">
                  Not available
                </span>
              )}
            </dd>
          </div>
        ))}
      </dl>
    </>
  );
}
