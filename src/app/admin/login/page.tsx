import { redirect } from "next/navigation";
import { SignInCard } from "@/components/admin/sign-in-card";
import { SignInForm } from "@/components/admin/sign-in-form";
import { getAdmin } from "@/lib/auth";

export const instant = false;

export default async function LoginPage() {
  if (await getAdmin()) redirect("/admin");

  return (
    <SignInCard title="Sign in">
      <SignInForm />
    </SignInCard>
  );
}
