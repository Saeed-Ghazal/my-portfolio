import "server-only";
import { supabaseUrl } from "./config";

/**
 * Calls one of the contact form's two database functions with the secret key.
 * Nothing else may use this key: the dashboard works with the admin's session.
 */
async function call(name: string, body: Record<string, string | null>) {
  const response = await fetch(`${supabaseUrl}/rest/v1/rpc/${name}`, {
    method: "POST",
    headers: {
      apikey: process.env.SUPABASE_SECRET_KEY ?? "",
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  const answer: unknown = await response.json().catch(() => null);
  if (response.ok) return answer;
  const code = (answer as { code?: string } | null)?.code ?? "";
  throw new Error(`Supabase answered ${response.status} ${code} to ${name}`);
}

/** Stores a message, unless it came before or a limit is reached. */
export async function storeMessage(message: {
  submissionId: string;
  name: string;
  email: string;
  message: string;
  /** From `visitorHash`. */
  visitor: string;
}) {
  const answer = await call("receive_message", {
    submission: message.submissionId,
    sender_name: message.name,
    sender_email: message.email,
    message: message.message,
    visitor: message.visitor,
  });
  if (answer === "stored" || answer === "repeated" || answer === "limited")
    return answer;
  throw new Error("Supabase gave an unknown answer to receive_message");
}

/** Notes beside the message whether the owner's email went out. */
export async function recordEmail(
  submissionId: string,
  result: { id: string } | { errorCode: string },
) {
  const sent = "id" in result;
  await call("record_email", {
    submission: submissionId,
    status: sent ? "sent" : "failed",
    provider_id: sent ? result.id : null,
    error_code: sent ? null : result.errorCode,
  });
}
