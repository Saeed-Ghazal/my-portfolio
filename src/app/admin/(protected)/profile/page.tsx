import {
  ProfileForm,
  type ProfileValues,
} from "@/components/admin/profile-form";
import { read } from "@/lib/admin-data";
import { requireAdmin } from "@/lib/auth";

export const instant = false;

export default async function ProfilePage() {
  const { supabase } = await requireAdmin();
  const profile = await read(
    supabase
      .from("profile")
      .select(
        "full_name,professional_title,short_intro,short_intro_accents,statement,statement_accents,bio,contact_email",
      )
      .single<ProfileValues>(),
  );
  if (!profile) throw new Error("Supabase has no profile row");

  return (
    <>
      <h1 className="text-4xl font-bold tracking-tight">Profile</h1>
      <ProfileForm profile={profile} />
    </>
  );
}
