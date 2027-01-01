import { ArrowUpRight } from "lucide-react";
import Image from "next/image";
import type { CSSProperties } from "react";
import type { Project } from "@/lib/content";

export function TechnologyList({ technologies }: { technologies: string[] }) {
  return (
    <ul
      aria-label="Technologies"
      className="mt-5 mb-7 flex flex-wrap gap-2 font-medium"
    >
      {technologies.map((technology) => (
        <li
          key={technology}
          className="rounded-full border border-line bg-text/5 px-3 py-1"
        >
          {technology}
        </li>
      ))}
    </ul>
  );
}

/** Above the card's own link, which covers all of it. */
export function DemoLink({ project }: { project: Project }) {
  if (!project.demoUrl) return null;
  return (
    <a
      href={project.demoUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="relative z-10 mt-4 flex items-center gap-1.5 self-start font-semibold underline underline-offset-4"
    >
      Live demo
      <span className="sr-only">: {project.title} (opens in a new tab)</span>
      <ArrowUpRight aria-hidden className="size-5" />
    </a>
  );
}

export function ProjectCard({
  project,
  span = "",
}: {
  project: Project;
  span?: string;
}) {
  return (
    <li
      style={{ "--glow": project.glow } as CSSProperties}
      className={`glass-card project-card flex flex-col rounded-[2rem] ${span}`}
    >
      <div className="card-photo relative h-[19rem] shrink-0 overflow-hidden sm:h-[22rem] lg:h-[27rem]">
        <Image
          src={project.image}
          alt={project.imageAlt}
          fill
          sizes="(min-width: 1024px) 55vw, (min-width: 768px) 50vw, 100vw"
          style={{ objectPosition: project.imagePosition }}
          className="project-image object-cover"
        />
      </div>
      <div className="flex flex-1 flex-col p-6 lg:p-8">
        <h3 className="text-[1.75rem] leading-tight font-bold tracking-tight lg:text-[2rem]">
          {project.title}
        </h3>
        <p className="mt-3 max-w-[58ch] text-lg leading-relaxed text-muted">
          {project.description}
        </p>
        <TechnologyList technologies={project.technologies} />
        <a
          href={project.githubUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-auto self-start font-semibold after:absolute after:inset-0 after:rounded-[2rem] focus-visible:outline-none focus-visible:after:outline-3 focus-visible:after:-outline-offset-4 focus-visible:after:outline-accent-text"
        >
          {/* The glass is on an inner element: on the link itself it would hold
              the stretched area above inside the button. */}
          <span className="glass flex items-center gap-1.5 rounded-full px-5 py-2.5">
            View on GitHub
            <span className="sr-only">
              : {project.title} (opens in a new tab)
            </span>
            <ArrowUpRight aria-hidden className="size-5" />
          </span>
        </a>
        <DemoLink project={project} />
      </div>
    </li>
  );
}
