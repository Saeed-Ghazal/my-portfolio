import { DeleteButton } from "@/components/admin/delete-button";
import { EditorPage } from "@/components/admin/editor-page";
import {
  ProjectForm,
  type ProjectValues,
} from "@/components/admin/project-form";
import { readItem } from "@/lib/admin-data";

export const instant = false;

export default async function ProjectPage({
  params,
}: PageProps<"/admin/projects/[id]">) {
  const project = await readItem<ProjectValues>(
    "projects",
    "id,title,description,github_url,demo_url,image_path,image_alt,image_position,glow,video_path,technologies,is_published",
    (await params).id,
  );

  return (
    <EditorPage
      title={project?.title ?? "New project"}
      back={{ href: "/admin/projects", label: "All projects" }}
    >
      <ProjectForm project={project} />
      {project && (
        <DeleteButton
          collection="projects"
          id={project.id}
          name={project.title}
        />
      )}
    </EditorPage>
  );
}
