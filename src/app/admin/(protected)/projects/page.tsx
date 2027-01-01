import { ListPage } from "@/components/admin/list-page";
import { readList } from "@/lib/admin-data";
import { fileUrl } from "@/lib/files";

export const instant = false;

type Row = {
  id: string;
  title: string;
  technologies: string[];
  image_path: string | null;
  is_published: boolean;
};

export default async function ProjectsPage() {
  const projects = await readList<Row>(
    "projects",
    "id,title,technologies,image_path,is_published",
  );

  return (
    <ListPage
      title="Projects"
      hint="The first one is shown larger. Drag a project by its handle, or use the arrows, to change the order."
      add="Add a project"
      collection="projects"
      page="/admin/projects"
      items={projects.map((project) => ({
        id: project.id,
        title: project.title,
        detail: project.technologies.join(", "),
        image: project.image_path ? fileUrl(project.image_path) : undefined,
        visible: project.is_published,
      }))}
    />
  );
}
