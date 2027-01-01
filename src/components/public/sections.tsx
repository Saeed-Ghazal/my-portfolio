import { ArrowUpRight } from "lucide-react";
import Image from "next/image";
import type { CSSProperties } from "react";
import {
  splitName,
  type Certificate,
  type Profile,
  type Project,
  type SkillGroup,
  type SocialLink,
} from "@/lib/content";
import { CertificateGallery } from "./certificate-gallery";
import { CadDimension } from "./cad-dimension";
import { ClosingRobot } from "./closing-robot";
import { ContactForm } from "./contact-form";
import { TrackerFrame } from "./face-tracker";
import { HiddenLetter } from "./hidden-letter";
import { ProjectRow } from "./project-row";
import { ProjectVideo } from "./project-video";
import { ShineArea } from "./shine-area";
import { ScanField } from "./scan-field";
import { ScanRings } from "./scan-rings";
import { SkillLogo } from "./skill-logo";
import { SocialIcon } from "./social-icon";
import { splitTinted } from "./tinted";

const section = "shell py-16 sm:py-20 lg:py-32";

function EmptyNote({ children }: { children: string }) {
  return <p className="mt-10 text-lg text-muted lg:mt-14">{children}</p>;
}

export function About({ profile }: { profile: Profile }) {
  const statement = splitTinted(
    profile.statement,
    profile.statementAccents,
  ).flatMap(({ text, tint }) =>
    text.split(/(?<=\s)/).map((word) => ({ word, tint })),
  );

  return (
    <section id="about" aria-labelledby="about-title" className="plain">
      <ScanField className="rings-about" />
      <div className={`${section} grid gap-8 lg:grid-cols-12`}>
        <div className="lg:col-span-4">
          <h2 id="about-title" className="section-title">
            About me
          </h2>
          {/* Traced from the same 3D model that stands in the hero. */}
          <div className="cad mt-8 max-lg:w-60 sm:max-lg:w-80 lg:mt-14">
            <div
              role="img"
              aria-label="Side and front drawings of the A-21 robot"
              className="cad-drawing"
            />
            <CadDimension />
          </div>
        </div>
        <div className="lg:col-span-8">
          <p className="lit-text text-2xl leading-[1.2] font-medium tracking-tight text-balance sm:text-3xl lg:text-4xl xl:text-5xl">
            {/* Each word lights up as the paragraph is scrolled into place. */}
            {statement.map(({ word, tint }, index) => (
              <span
                key={index}
                className={`lit-word ${tint}`}
                style={{ "--at": index / statement.length } as CSSProperties}
              >
                {word}
              </span>
            ))}
          </p>
          <div className="mt-10 max-w-[60ch] text-lg leading-relaxed lg:text-xl text-muted">
            <p className="font-semibold text-text">
              {profile.fullName}, {profile.title}
            </p>
            <p className="mt-2">{profile.bio}</p>
          </div>
        </div>
      </div>
    </section>
  );
}

// Two cards, then three. The last fills its row on tablets.
const spans = [
  "lg:col-span-5",
  "lg:col-span-7",
  "lg:col-span-4",
  "lg:col-span-4",
  "md:col-span-2 md:max-lg:[&_.card-photo]:h-[32rem] lg:col-span-4",
];

function TechnologyList({ technologies }: { technologies: string[] }) {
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

// Where the robot is in its photo: the center and width of the frame, in percent
// of the photo. It belongs to that one photo, so another photo gets no frame.
type Area = { x: number; y: number; width: number };
const trackedAreas: Record<string, Area> = {
  "/images/projects/face-tracking-robot.webp": { x: 36.7, y: 22, width: 23 },
};

/**
 * The hero's tracking frame, on the robot that does the tracking. The frame is
 * placed inside a box that covers the photo exactly, which holds as long as the
 * photo is square and its slot is taller than wide.
 */
function TrackedArea({
  area,
  position = "50%",
}: {
  area: Area;
  position?: string;
}) {
  const across = position.split(" ")[0];

  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-y-0 aspect-square"
      style={{ left: across, translate: `-${across} 0` }}
    >
      <div
        className="project-tracker"
        style={{
          left: `${area.x}%`,
          top: `${area.y}%`,
          width: `${area.width}%`,
        }}
      >
        <TrackerFrame />
      </div>
    </div>
  );
}

function FeaturedProject({ project }: { project: Project }) {
  const tracked = trackedAreas[project.image];

  return (
    <article
      style={{ "--glow": project.glow } as CSSProperties}
      className="glass-card featured-card mt-10 grid rounded-[2rem] lg:mt-14 lg:h-[37rem] lg:grid-cols-12"
    >
      <div
        className={`grid h-[24rem] gap-3 p-3 sm:h-[34rem] lg:order-last lg:col-span-8 lg:h-full lg:gap-4 lg:p-4 lg:pl-0 ${
          project.video ? "grid-cols-[1.3fr_1fr]" : ""
        }`}
      >
        <div className="featured-photo relative overflow-hidden rounded-3xl border border-line">
          <div className="featured-photo-layer absolute inset-0">
            <Image
              src={project.image}
              alt={project.imageAlt}
              fill
              sizes="(min-width: 1024px) 45vw, 60vw"
              style={{ objectPosition: project.imagePosition }}
              className="object-cover"
            />
            {tracked && (
              <TrackedArea area={tracked} position={project.imagePosition} />
            )}
          </div>
        </div>
        {project.video && (
          <div className="featured-video overflow-hidden rounded-3xl border border-line">
            <ProjectVideo {...project.video} />
          </div>
        )}
      </div>
      <div className="flex flex-col p-6 sm:p-8 lg:col-span-4 lg:justify-center">
        <h3 className="text-4xl leading-none font-bold tracking-tight lg:text-[2.5rem] xl:text-[min(4.1vw,3.7rem)]">
          {project.title}
        </h3>
        <p className="mt-5 text-lg leading-relaxed text-muted lg:text-xl xl:mt-7 xl:text-2xl xl:leading-normal">
          {project.description}
        </p>
        <TechnologyList technologies={project.technologies} />
        <a
          href={project.githubUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-2 self-start rounded-full glass px-6 py-3.5 font-semibold"
        >
          View on GitHub
          <span className="sr-only">
            : {project.title} (opens in a new tab)
          </span>
          <ArrowUpRight aria-hidden className="size-5" />
        </a>
      </div>
    </article>
  );
}

function ProjectCard({ project, span }: { project: Project; span: string }) {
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
      </div>
    </li>
  );
}

export function Projects({ projects }: { projects: Project[] }) {
  const [featured, ...others] = projects;

  return (
    <section id="projects" aria-labelledby="projects-title" className="plain">
      <ScanField className="rings-projects" />
      <div className={section}>
        <h2 id="projects-title" className="section-title">
          Projects
        </h2>
        {featured ? (
          <ShineArea>
            <FeaturedProject project={featured} />
            {others.length > 0 && (
              <ProjectRow count={others.length}>
                {others.map((project, index) => (
                  <ProjectCard
                    key={project.id}
                    project={project}
                    span={spans[index % spans.length]}
                  />
                ))}
              </ProjectRow>
            )}
          </ShineArea>
        ) : (
          <EmptyNote>No projects to show yet.</EmptyNote>
        )}
      </div>
    </section>
  );
}

export function Skills({ skillGroups }: { skillGroups: SkillGroup[] }) {
  const core = skillGroups.flatMap((group) =>
    group.skills.filter((skill) => skill.core),
  );
  const groups = skillGroups
    .map((group) => ({
      label: group.label,
      skills: group.skills.filter((skill) => !skill.core),
    }))
    .filter((group) => group.skills.length > 0);

  return (
    <section id="skills" aria-labelledby="skills-title" className="band">
      <div className={section}>
        <h2 id="skills-title" className="section-title">
          Skills
        </h2>
        {skillGroups.length === 0 && (
          <EmptyNote>No skills to show yet.</EmptyNote>
        )}
        {core.length > 0 && (
          <div className="skill-group lead mt-10 pt-8 lg:mt-14 lg:pt-12">
            <h3 className="text-xl font-semibold text-muted lg:text-2xl">
              Core skills
            </h3>
            <ShineArea>
              <ul className="mt-6 grid auto-rows-fr grid-cols-2 gap-3 sm:grid-cols-3 lg:mt-8 lg:gap-4 xl:grid-cols-6">
                {core.map((skill, position) => (
                  <li
                    key={skill.name}
                    style={{ "--i": position } as CSSProperties}
                    className="skill glass-card skill-tile flex flex-col gap-5 rounded-3xl p-4 text-lg leading-tight font-bold tracking-tight max-[359px]:text-base sm:p-5 sm:text-xl lg:gap-7 lg:p-6 lg:text-2xl"
                  >
                    <SkillLogo skill={skill} />
                    {skill.name}
                  </li>
                ))}
              </ul>
            </ShineArea>
          </div>
        )}
        <div className="mt-14 grid gap-y-10 lg:mt-20 lg:gap-y-9">
          {groups.map((group) => (
            <div
              key={group.label}
              className="skill-group pt-6 lg:grid lg:grid-cols-12 lg:gap-x-5 lg:pt-8"
            >
              <h3 className="text-xl font-semibold text-muted lg:col-span-3 lg:flex lg:min-h-9 lg:items-center lg:self-start">
                {group.label}
              </h3>
              <ul className="mt-5 grid grid-cols-2 gap-x-4 gap-y-4 sm:flex sm:flex-wrap sm:gap-x-9 lg:col-span-9 lg:mt-0 xl:gap-x-11">
                {group.skills.map((skill, position) => (
                  <li
                    key={skill.name}
                    style={{ "--i": position } as CSSProperties}
                    className="skill flex items-center gap-3 text-lg leading-tight font-medium"
                  >
                    <SkillLogo skill={skill} />
                    {skill.name}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Certificates({
  certificates,
}: {
  certificates: Certificate[];
}) {
  return (
    <section
      id="certificates"
      aria-labelledby="certificates-title"
      className="plain"
    >
      <ScanField className="rings-certificates" />
      <div className={section}>
        <h2 id="certificates-title" className="section-title">
          Certificates
        </h2>
        {certificates.length > 0 ? (
          <CertificateGallery certificates={certificates} />
        ) : (
          <EmptyNote>No certificates to show yet.</EmptyNote>
        )}
      </div>
    </section>
  );
}

export function Contact({
  profile,
  socialLinks,
}: {
  profile: Profile;
  socialLinks: SocialLink[];
}) {
  const name = splitName(profile.fullName);

  return (
    <section
      id="contact"
      aria-labelledby="contact-title"
      className="contact on-violet"
    >
      {/* Around the robot, whose rings are placed with it below. */}
      <ScanField />
      <div className={`${section} contact-grid grid gap-14 lg:grid-cols-12`}>
        <div className="relative lg:col-span-5">
          <HiddenLetter where="contact" className="contact-letter" />
          <h2 id="contact-title" className="contact-title">
            Let’s talk
          </h2>
          <p className="mt-5 max-w-[42ch] text-lg leading-relaxed lg:text-xl">
            Have a project, a role or a question? Send me a message or find me
            here.
          </p>
          {/* Four icons side by side on small screens, buttons beside the form. */}
          <ul className="mt-8 grid max-w-md grid-cols-4 gap-2 lg:mt-9 lg:grid-cols-1 lg:gap-3 xl:grid-cols-2">
            {socialLinks.map((link) => (
              <li key={link.platform}>
                <a
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex flex-col items-center gap-2 text-sm font-semibold lg:flex-row lg:gap-3 lg:rounded-full lg:glass lg:py-3.5 lg:pr-5 lg:pl-6 lg:text-lg"
                >
                  <span className="grid place-items-center max-lg:size-14 rounded-full max-lg:glass lg:block">
                    <SocialIcon platform={link.platform} />
                  </span>
                  <span className="underline-offset-4 max-lg:group-hover:underline lg:flex-1">
                    {link.label}
                    <span className="sr-only"> (opens in a new tab)</span>
                  </span>
                  <ArrowUpRight
                    aria-hidden
                    className="hidden size-5 transition-transform group-hover:translate-x-1 lg:block group-hover:-translate-y-1"
                  />
                </a>
              </li>
            ))}
          </ul>
        </div>
        <div className="lg:col-span-7">
          <ContactForm
            email={profile.contactEmail}
            siteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? ""}
          />
        </div>
      </div>
      <div className="shell">
        <div className="closing">
          <ScanRings className="rings-closing" />
          {/* The robot parks on the tall letters, beside the send button. */}
          <ClosingRobot />
          <p aria-hidden className="closing-name">
            <span>{name.first}</span> <span>{name.last}</span>
          </p>
        </div>
      </div>
    </section>
  );
}
