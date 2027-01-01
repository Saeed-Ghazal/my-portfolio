import { notFound } from "next/navigation";
import { z } from "zod";
import { deleteMessage } from "@/app/admin/(protected)/message-actions";
import { DeleteButton } from "@/components/admin/delete-button";
import { EditorPage } from "@/components/admin/editor-page";
import {
  EmailStatus,
  type EmailStatusValue,
} from "@/components/admin/email-status";
import { LocalTime } from "@/components/admin/local-time";
import { ReadMarker } from "@/components/admin/read-marker";
import { read } from "@/lib/admin-data";
import { requireAdmin } from "@/lib/auth";

export const instant = false;

type Row = {
  id: string;
  name: string;
  email: string;
  body: string;
  is_read: boolean;
  email_status: EmailStatusValue;
  email_error_code: string | null;
  created_at: string;
};

export default async function MessagePage({
  params,
}: PageProps<"/admin/messages/[id]">) {
  const { supabase } = await requireAdmin();
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const message = await read(
    supabase
      .from("messages")
      .select(
        "id,name,email,body,is_read,email_status,email_error_code,created_at",
      )
      .eq("id", id)
      .maybeSingle<Row>(),
  );
  if (!message) notFound();

  return (
    <EditorPage
      title={`Message from ${message.name}`}
      back={{ href: "/admin/messages", label: "All messages" }}
    >
      <dl className="grid max-w-2xl grid-cols-[auto_1fr] gap-x-6 gap-y-2">
        <dt className="text-muted">Email</dt>
        <dd>
          <a
            href={`mailto:${encodeURIComponent(message.email).replace("%40", "@")}`}
            className="font-semibold break-all text-accent-text underline underline-offset-4"
          >
            {message.email}
          </a>
        </dd>
        <dt className="text-muted">Received</dt>
        <dd>
          <LocalTime value={message.created_at} />
        </dd>
        <dt className="text-muted">Your copy</dt>
        <dd>
          <EmailStatus status={message.email_status} />
          {message.email_error_code && ` (${message.email_error_code})`}
        </dd>
      </dl>
      <p
        dir="auto"
        className="my-8 max-w-2xl rounded-2xl border border-line bg-surface p-5 break-words whitespace-pre-wrap sm:p-6"
      >
        {message.body}
      </p>
      <ReadMarker id={message.id} isRead={message.is_read} />
      <DeleteButton
        name={`Message from ${message.name}`}
        remove={deleteMessage.bind(null, message.id)}
      />
    </EditorPage>
  );
}
