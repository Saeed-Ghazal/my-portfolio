import Link from "next/link";
import {
  EmailStatus,
  type EmailStatusValue,
} from "@/components/admin/email-status";
import { LocalTime } from "@/components/admin/local-time";
import { read } from "@/lib/admin-data";
import { requireAdmin } from "@/lib/auth";

export const instant = false;

const PER_PAGE = 25;

type Row = {
  id: string;
  name: string;
  email: string;
  is_read: boolean;
  email_status: EmailStatusValue;
  created_at: string;
};

export default async function MessagesPage({
  searchParams,
}: PageProps<"/admin/messages">) {
  const { supabase } = await requireAdmin();
  const asked = Number((await searchParams).page);
  const page =
    Number.isInteger(asked) && asked > 0 && asked < 10_000 ? asked : 1;
  const first = (page - 1) * PER_PAGE;
  // One more than the page shows tells whether there are older ones.
  const rows =
    (await read(
      supabase
        .from("messages")
        .select("id,name,email,is_read,email_status,created_at")
        .order("created_at", { ascending: false })
        .order("id")
        .range(first, first + PER_PAGE)
        .returns<Row[]>(),
    )) ?? [];
  const messages = rows.slice(0, PER_PAGE);

  return (
    <>
      <h1 className="text-4xl font-bold tracking-tight">Messages</h1>
      <p className="mt-3 max-w-[65ch] text-muted">
        What visitors wrote through the contact form, newest first. Each one is
        kept here even when its email fails.
      </p>
      {messages.length > 0 ? (
        <ul className="mt-8 grid gap-3">
          {messages.map((message) => (
            <li
              key={message.id}
              className="relative flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 rounded-2xl border border-line bg-surface p-5 hover:border-accent-text"
            >
              <div className="min-w-0">
                <Link
                  href={`/admin/messages/${message.id}`}
                  // Covers the whole row.
                  className={`break-words after:absolute after:inset-0 after:rounded-2xl ${message.is_read ? "" : "font-bold"}`}
                >
                  <bdi>{message.name}</bdi>
                </Link>
                {!message.is_read && (
                  <span className="ml-3 rounded-full bg-violet px-2.5 py-0.5 text-sm font-semibold text-white">
                    New
                  </span>
                )}
                <p className="break-all text-muted">{message.email}</p>
              </div>
              <p className="flex flex-wrap gap-x-4 text-muted">
                <EmailStatus status={message.email_status} />
                <LocalTime value={message.created_at} />
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-8 text-lg">
          {page === 1 ? "No messages yet." : "There are no older messages."}
        </p>
      )}
      {(page > 1 || rows.length > PER_PAGE) && (
        <nav aria-label="Pages of messages" className="mt-8 flex gap-6">
          {page > 1 && (
            <Link
              href={`/admin/messages?page=${page - 1}`}
              className="font-semibold text-accent-text underline underline-offset-4"
            >
              Newer
            </Link>
          )}
          {rows.length > PER_PAGE && (
            <Link
              href={`/admin/messages?page=${page + 1}`}
              className="font-semibold text-accent-text underline underline-offset-4"
            >
              Older
            </Link>
          )}
        </nav>
      )}
    </>
  );
}
