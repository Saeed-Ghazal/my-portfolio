import { signOut } from "@/app/admin/actions";
import { AdminNav } from "@/components/admin/admin-nav";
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
          <AdminNav />
          <form action={signOut}>
            <SubmitButton plain>Sign out</SubmitButton>
          </form>
        </div>
      </header>
      <main className="shell py-10 lg:py-14">{children}</main>
    </>
  );
}
