import "server-only";
import type { ContactMessage } from "./contact";

/**
 * Sends a visitor's message to the owner through Resend. Answering the email
 * writes to the visitor. It is plain text, so nothing in it can act as HTML.
 * Resend sends one email per `submissionId`, for a day. The text has to be the
 * same each time for that, so the time is left to the email's own date.
 */
export async function sendContactEmail(
  { name, email, message }: ContactMessage,
  submissionId: string,
  config: { apiKey: string; from: string; to: string },
) {
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.apiKey}`,
      "Content-Type": "application/json",
      "Idempotency-Key": `contact/${submissionId}`,
    },
    body: JSON.stringify({
      from: config.from,
      to: [config.to],
      reply_to: email,
      subject: `Portfolio message from ${name}`,
      text: `Name: ${name}\nEmail: ${email}\n\n${message}`,
    }),
    signal: AbortSignal.timeout(10000),
  });
  if (response.ok) return;
  const error: { name?: string } = await response.json().catch(() => ({}));
  throw new Error(`Resend answered ${response.status} ${error.name ?? ""}`);
}
