"use client";

import { useState } from "react";
import { saveProject } from "@/app/admin/(protected)/content-actions";
import { ProjectCard } from "@/components/public/project-card";
import { fileUrl } from "@/lib/files";
import { limits } from "@/lib/validation";
import { Checkbox, SaveBar, TextArea, TextField } from "./form-fields";
import { addImage, ImageField } from "./image-field";
import type { PreparedImage } from "./prepare-image";
import { useSave } from "./use-save";

export type ProjectValues = {
  id: string;
  title: string;
  description: string;
  github_url: string;
  demo_url: string | null;
  image_path: string | null;
  image_alt: string;
  image_position: string | null;
  glow: string | null;
  video_path: string | null;
  technologies: string[];
  is_published: boolean;
};

export function ProjectForm({ project }: { project: ProjectValues | null }) {
  const [image, setImage] = useState<PreparedImage | null>(null);
  const [title, setTitle] = useState(project?.title ?? "");
  const [description, setDescription] = useState(project?.description ?? "");
  const [technologies, setTechnologies] = useState(
    project?.technologies.join(", ") ?? "",
  );
  const [demoUrl, setDemoUrl] = useState(project?.demo_url ?? "");
  const [glow, setGlow] = useState(project?.glow ?? "#b79cff");
  const [across, setAcross] = useState(
    () => readPosition(project?.image_position)[0],
  );
  const [down, setDown] = useState(
    () => readPosition(project?.image_position)[1],
  );
  const position = `${across}% ${down}%`;
  const { state, errors, pending, formProps } = useSave(saveProject, (form) =>
    addImage(form, image),
  );

  const shown =
    image?.url ?? (project?.image_path ? fileUrl(project.image_path) : null);

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_25rem]">
      <form {...formProps} className="grid max-w-2xl gap-6">
        <input type="hidden" name="id" value={project?.id ?? ""} />
        <TextField
          label="Title"
          name="title"
          value={title}
          onChange={(event) => setTitle(event.currentTarget.value)}
          maxLength={limits.projectTitle}
          error={errors.title}
        />
        <TextArea
          label="Description"
          name="description"
          value={description}
          onChange={(event) => setDescription(event.currentTarget.value)}
          maxLength={limits.description}
          hint="One or two sentences fit the card best."
          error={errors.description}
        />
        <TextField
          label="Technologies"
          name="technologies"
          value={technologies}
          onChange={(event) => setTechnologies(event.currentTarget.value)}
          hint="With commas between them, like: Python, OpenCV"
          error={errors.technologies}
        />
        <TextField
          label="GitHub address"
          name="github_url"
          type="url"
          defaultValue={project?.github_url}
          placeholder="https://github.com/…"
          error={errors.github_url}
        />
        <TextField
          label="Demo address (optional)"
          name="demo_url"
          type="url"
          value={demoUrl}
          onChange={(event) => setDemoUrl(event.currentTarget.value)}
          placeholder="https://…"
          error={errors.demo_url}
        />
        <ImageField
          // Empty again once the chosen image was saved.
          key={project?.image_path}
          label={shown ? "Replace the photo" : "Photo"}
          hint={
            project?.video_path
              ? "The project's video stays beside the photo."
              : undefined
          }
          error={errors.image}
          image={image}
          onChange={(chosen) => {
            setImage(chosen);
            if (chosen) setGlow(chosen.color);
          }}
        />
        <TextField
          label="Description of the photo"
          name="image_alt"
          defaultValue={project?.image_alt}
          maxLength={limits.imageAlt}
          hint="What it shows, for people who cannot see it."
          error={errors.image_alt}
        />
        <fieldset className="grid gap-4">
          <legend className="font-semibold">Part of the photo to show</legend>
          <input type="hidden" name="image_position" value={position} />
          <Slider label="Left to right" value={across} onChange={setAcross} />
          <Slider label="Top to bottom" value={down} onChange={setDown} />
        </fieldset>
        <div>
          <label htmlFor="glow" className="font-semibold">
            Light on the card’s edge
          </label>
          <input
            id="glow"
            type="color"
            name="glow"
            value={glow}
            onChange={(event) => setGlow(event.currentTarget.value)}
            className="mt-2 block h-11 w-20 cursor-pointer rounded-xl border border-line bg-transparent p-1"
          />
          <p className="mt-2 text-muted">Taken from each new photo.</p>
        </div>
        <Checkbox
          label="Show it on the site"
          name="is_published"
          defaultChecked={project?.is_published ?? false}
        />
        <SaveBar state={state} pending={pending} />
      </form>
      <section
        aria-labelledby="preview-title"
        className="lg:sticky lg:top-8 lg:self-start"
      >
        <h2 id="preview-title" className="text-xl font-semibold">
          Preview
        </h2>
        <p className="mt-1 mb-4 text-muted">
          The first project of the list is shown larger.
        </p>
        {shown ? (
          <ul inert className="grid">
            <ProjectCard
              project={{
                id: "preview",
                title: title || "Title",
                description,
                githubUrl: "#",
                demoUrl: demoUrl || undefined,
                image: shown,
                imageAlt: "",
                imagePosition: position,
                glow,
                technologies: technologies
                  .split(",")
                  .map((item) => item.trim())
                  .filter(
                    (item, index, all) => item && all.indexOf(item) === index,
                  ),
              }}
            />
          </ul>
        ) : (
          <p className="rounded-3xl border border-dashed border-line p-8 text-muted">
            Choose a photo to see the card.
          </p>
        )}
      </section>
    </div>
  );
}

function readPosition(position: string | null | undefined) {
  const [across = 50, down = 50] =
    position?.match(/\d+/g)?.map((part) => Number(part)) ?? [];
  return [across, down];
}

function Slider({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className="grid grid-cols-[8rem_1fr] items-center gap-4">
      {label}
      <input
        type="range"
        min={0}
        max={100}
        value={value}
        onChange={(event) => onChange(event.currentTarget.valueAsNumber)}
        className="h-11 w-full accent-violet"
      />
    </label>
  );
}
