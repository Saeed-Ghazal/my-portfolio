// The site's public address. Vercel provides the second value while building:
// the shortest production domain, so a custom domain is picked up by itself.
const vercelHost = process.env.VERCEL_PROJECT_PRODUCTION_URL;

export const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (vercelHost ? `https://${vercelHost}` : "http://localhost:3000");
