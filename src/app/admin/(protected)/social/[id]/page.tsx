import { DeleteButton } from "@/components/admin/delete-button";
import { EditorPage } from "@/components/admin/editor-page";
import {
  SocialLinkForm,
  type SocialLinkValues,
} from "@/components/admin/social-link-form";
import { readItem, readList } from "@/lib/admin-data";
import { platforms, type SocialPlatform } from "@/lib/platforms";

export const instant = false;

export default async function SocialLinkPage({
  params,
}: PageProps<"/admin/social/[id]">) {
  const { id } = await params;
  const [link, all] = await Promise.all([
    readItem<SocialLinkValues>(
      "social_links",
      "id,platform,label,url,is_active",
      id,
    ),
    readList<{ platform: SocialPlatform }>("social_links", "platform"),
  ]);
  const taken = new Set(all.map((row) => row.platform));
  const free = (Object.keys(platforms) as SocialPlatform[]).filter(
    (platform) =>
      platform === "other" ||
      platform === link?.platform ||
      !taken.has(platform),
  );

  return (
    <EditorPage
      title={link?.label ?? "New link"}
      back={{ href: "/admin/social", label: "All links" }}
    >
      <SocialLinkForm link={link} free={free} />
      {link && (
        <DeleteButton
          collection="social_links"
          id={link.id}
          name={link.label}
        />
      )}
    </EditorPage>
  );
}
