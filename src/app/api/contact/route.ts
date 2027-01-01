import { checkContact, type ContactMessage } from "@/lib/contact";
import { sendContactEmail } from "@/lib/email";
import { visitorHash } from "@/lib/rate-limit";
import { supabaseUrl } from "@/lib/supabase/config";
import { recordEmail, storeMessage } from "@/lib/supabase/privileged";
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
      // The database cannot hold the NUL character.
      typeof fields[key] === "string"
        ? fields[key].replaceAll("\0", "").trim()
        : "";
    return text;
  } catch {
    return null;
  }
}

/**
 * Receives the contact form: stores the message, then emails it to the owner.
 * A stored message counts as sent, because the dashboard shows it even when its
 * email fails.
 */
export async function POST(request: Request) {
  const {
    TURNSTILE_SECRET_KEY: secret,
    RESEND_API_KEY: apiKey,
    CONTACT_FROM_EMAIL: from,
    CONTACT_TO_EMAIL: to,
    SUPABASE_SECRET_KEY: databaseKey,
    RATE_LIMIT_SECRET: hashSecret,
  } = process.env;
  if (!secret || !apiKey || !from || !to || !supabaseUrl || !databaseKey)
    return refuse(503, "the settings in .env.example are missing");
  if (!hashSecret || hashSecret.length < 32)
    return refuse(503, "RATE_LIMIT_SECRET needs 32 characters or more");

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
    const answer = await storeMessage({
      ...message,
      submissionId,
      visitor: visitorHash(request.headers, hashSecret),
    });
    if (answer === "limited") return refuse(429, "limit reached");
    // It was stored before, and its email was tried then.
    if (answer === "repeated") return Response.json({ ok: true });
  } catch (error) {
    return refuse(502, error instanceof Error ? error.message : "unknown");
  }

  const email = await sendContactEmail(message, submissionId, {
    apiKey,
    from,
    to,
  });
  if ("errorCode" in email)
    console.error(`The email about a message failed: ${email.errorCode}`);
  try {
    await recordEmail(submissionId, email);
  } catch (error) {
    console.error("The email's result was not noted:", error);
  }
  return Response.json({ ok: true });
}
