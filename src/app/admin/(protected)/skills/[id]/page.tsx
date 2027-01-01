import { DeleteButton } from "@/components/admin/delete-button";
import { EditorPage } from "@/components/admin/editor-page";
import { SkillForm, type SkillValues } from "@/components/admin/skill-form";
import { readItem, readList } from "@/lib/admin-data";

export const instant = false;

export default async function SkillPage({
  params,
}: PageProps<"/admin/skills/[id]">) {
  const { id } = await params;
  const [skill, all] = await Promise.all([
    readItem<SkillValues>(
      "skills",
      "id,name,group_label,is_core,logo_path,icon,is_published",
      id,
    ),
    readList<{ group_label: string }>("skills", "group_label"),
  ]);

  return (
    <EditorPage
      title={skill?.name ?? "New skill"}
      back={{ href: "/admin/skills", label: "All skills" }}
    >
      <SkillForm
        skill={skill}
        groups={[...new Set(all.map((row) => row.group_label))]}
      />
      {skill && (
        <DeleteButton collection="skills" id={skill.id} name={skill.name} />
      )}
    </EditorPage>
  );
}
