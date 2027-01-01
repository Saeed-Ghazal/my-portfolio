import Link from "next/link";
import { signOut } from "@/app/admin/actions";
import { SubmitButton } from "@/components/admin/fields";
import { requireAdmin } from "@/lib/auth";

export const instant = false;

// Next.js can show a page without running its layout again, so this check does
// not replace the one in each page.
export default async function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireAdmin();

  return (
    <>
      <header className="border-b border-line">
        <div className="shell flex flex-wrap items-center justify-between gap-x-8 gap-y-3 py-4">
          <nav aria-label="Admin" className="flex flex-wrap gap-x-6 gap-y-2">
            <Link href="/admin" className="py-2 font-semibold">
              Overview
            </Link>
            <Link href="/admin/mfa" className="py-2 font-semibold">
              Devices
            </Link>
            <Link href="/" className="py-2 font-semibold text-muted">
              View site
            </Link>
          </nav>
          <form action={signOut}>
            <SubmitButton plain>Sign out</SubmitButton>
          </form>
        </div>
      </header>
      <main className="shell py-10 lg:py-14">{children}</main>
    </>
  );
}
