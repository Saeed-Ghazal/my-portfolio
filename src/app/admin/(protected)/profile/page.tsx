import {
  ProfileForm,
  type ProfileValues,
} from "@/components/admin/profile-form";
import { read } from "@/lib/admin-data";
import { requireAdmin } from "@/lib/auth";
import { snapshot } from "@/lib/content";
import { fileUrl } from "@/lib/files";

export const instant = false;

export default async function ProfilePage() {
  const { supabase } = await requireAdmin();
  const profile = await read(
    supabase
      .from("profile")
      .select(
        "full_name,professional_title,short_intro,short_intro_accents,statement,statement_accents,bio,contact_email,avatar_path",
      )
      .single<ProfileValues & { avatar_path: string | null }>(),
  );
  if (!profile) throw new Error("Supabase has no profile row");
  const { avatar_path, ...values } = profile;

  return (
    <>
      <h1 className="text-4xl font-bold tracking-tight">Profile</h1>
      <ProfileForm
        profile={values}
        portrait={
          avatar_path ? fileUrl(avatar_path) : snapshot.profile.portrait
        }
      />
    </>
  );
}
