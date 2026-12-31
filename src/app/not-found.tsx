import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <main className="shell flex min-h-svh flex-col items-start justify-center gap-6 py-16">
      <h1 className="section-title">Page not found</h1>
      <p className="max-w-[42ch] text-lg leading-relaxed text-muted lg:text-xl">
        There is nothing at this address. Everything on this site is on one
        page.
      </p>
      <Link
        href="/"
        className="rounded-full glass glass-violet px-7 py-3.5 font-semibold"
      >
        Go to the home page
      </Link>
    </main>
  );
}
