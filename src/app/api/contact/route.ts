import { checkContact, type ContactMessage } from "@/lib/contact";
import { sendContactEmail } from "@/lib/email";
import { passedTurnstile } from "@/lib/turnstile";

// A full message in any script, with the Turnstile token, fits well inside.
const MAX_BYTES = 64_000;
const uuid = /^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i;

// Visitors never learn why: the reason is only in the server's log, which
// never holds the message, the sender or a secret.
function refuse(status: number, reason: string) {
  console.warn(`Contact message refused: ${reason}`);
  return Response.json({ ok: false }, { status });
}

async function readFields(request: Request) {
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    return null;
  if (Number(request.headers.get("content-length")) > MAX_BYTES) return null;
  const body = await request.text();
  if (body.length > MAX_BYTES) return null;
  try {
    const data: unknown = JSON.parse(body);
    if (typeof data !== "object" || data === null) return null;
    const fields = data as Record<string, unknown>;
    const text = (key: string) =>
      typeof fields[key] === "string" ? fields[key].trim() : "";
    return text;
  } catch {
    return null;
  }
}

/**
 * Receives the contact form and emails it to the owner. Nothing is stored:
 * storage and the limit per visitor come with the database.
 */
export async function POST(request: Request) {
  const {
    TURNSTILE_SECRET_KEY: secret,
    RESEND_API_KEY: apiKey,
    CONTACT_FROM_EMAIL: from,
    CONTACT_TO_EMAIL: to,
  } = process.env;
  if (!secret || !apiKey || !from || !to)
    return refuse(503, "the settings in .env.example are missing");

  const text = await readFields(request);
  if (!text) return refuse(400, "unreadable or too large");
  // A field no person sees. Only bots fill it in.
  if (text("website")) return refuse(400, "honeypot");

  const message: ContactMessage = {
    // On one line, because it goes into the subject.
    name: text("name").replace(/[\s\p{Cc}]+/gu, " "),
    email: text("email"),
    message: text("message"),
  };
  const submissionId = text("submissionId");
  if (Object.keys(checkContact(message)).length || !uuid.test(submissionId))
    return refuse(400, "invalid fields");

  try {
    if (!(await passedTurnstile(text("token"), secret)))
      return refuse(403, "Turnstile");
    await sendContactEmail(message, submissionId, { apiKey, from, to });
  } catch (error) {
    return refuse(502, error instanceof Error ? error.message : "unknown");
  }
  return Response.json({ ok: true });
}
