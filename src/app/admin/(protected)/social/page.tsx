import { ListPage } from "@/components/admin/list-page";
import { readList } from "@/lib/admin-data";

export const instant = false;

type Row = { id: string; label: string; url: string; is_active: boolean };

export default async function SocialLinksPage() {
  const links = await readList<Row>("social_links", "id,label,url,is_active");

  return (
    <ListPage
      title="Links"
      hint="Shown beside the contact form, in this order."
      add="Add a link"
      collection="social_links"
      page="/admin/social"
      items={links.map((link) => ({
        id: link.id,
        title: link.label,
        detail: link.url,
        visible: link.is_active,
      }))}
    />
  );
}
