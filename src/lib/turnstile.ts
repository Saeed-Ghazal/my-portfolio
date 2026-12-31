import "server-only";

/** Whether Cloudflare confirms that this visitor passed the check. */
export async function passedTurnstile(token: string, secret: string) {
  const response = await fetch(
    "https://challenges.cloudflare.com/turnstile/v0/siteverify",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ secret, response: token }),
      signal: AbortSignal.timeout(8000),
    },
  );
  const result: { success?: boolean } = await response.json();
  return result.success === true;
}
