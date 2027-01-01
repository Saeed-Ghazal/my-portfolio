import { ListPage } from "@/components/admin/list-page";
import { readList } from "@/lib/admin-data";

export const instant = false;

type Row = {
  id: string;
  name: string;
  group_label: string;
  is_core: boolean;
  is_published: boolean;
};

export default async function SkillsPage() {
  const skills = await readList<Row>(
    "skills",
    "id,name,group_label,is_core,is_published",
  );

  return (
    <ListPage
      title="Skills"
      hint="The site shows core skills first, then the groups, in the order of each group’s first skill here."
      add="Add a skill"
      collection="skills"
      page="/admin/skills"
      items={skills.map((skill) => ({
        id: skill.id,
        title: skill.name,
        detail: skill.is_core
          ? `${skill.group_label}, core skill`
          : skill.group_label,
        visible: skill.is_published,
      }))}
    />
  );
}
