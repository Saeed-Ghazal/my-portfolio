import "server-only";
import { createHmac } from "node:crypto";
import { isIP } from "node:net";

/**
 * One connection usually owns a whole IPv6 block (/64) and can change its
 * address inside it at will, so the block counts as one visitor.
 */
function network(address: string) {
  const mapped = address.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/i);
  if (mapped) return mapped[1];
  if (isIP(address) !== 6) return address;
  const [start, end] = address.split("%")[0].toLowerCase().split("::");
  const groups = start ? start.split(":") : [];
  if (end !== undefined) {
    const last = end ? end.split(":") : [];
    while (groups.length + last.length < 8) groups.push("0");
    groups.push(...last);
  }
  return groups
    .slice(0, 4)
    .map((group) => parseInt(group, 16).toString(16))
    .join(":");
}

/**
 * Stands for the visitor in the message limits. Without the secret nobody can
 * turn it back into the address, which is never stored.
 */
export function visitorHash(headers: Headers, secret: string) {
  // Vercel sets this header itself, so a visitor cannot make one up.
  const address = headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "";
  // Visitors without an address share one limit.
  const visitor = isIP(address) ? network(address) : "unknown";
  return createHmac("sha256", secret).update(visitor).digest("hex");
}
