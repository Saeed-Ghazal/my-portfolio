import "server-only";
import type { ContactMessage } from "./contact";

/**
 * Sends a visitor's message to the owner through Resend. Answering the email
 * writes to the visitor. It is plain text, so nothing in it can act as HTML.
 * Returns Resend's ID of the email, or a short code of what went wrong. An
 * accepted email can still fail to arrive.
 */
export async function sendContactEmail(
  { name, email, message }: ContactMessage,
  submissionId: string,
  config: { apiKey: string; from: string; to: string },
): Promise<{ id: string } | { errorCode: string }> {
  try {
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
    const answer: { id?: string; name?: string } = await response
      .json()
      .catch(() => ({}));
    if (response.ok) return { id: answer.id ?? "" };
    return { errorCode: `${response.status} ${answer.name ?? ""}`.trim() };
  } catch (error) {
    const timedOut = error instanceof Error && error.name === "TimeoutError";
    return { errorCode: timedOut ? "timeout" : "unreachable" };
  }
}
