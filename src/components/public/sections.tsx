import { ArrowUpRight, Mail } from "lucide-react";
import Image from "next/image";
import type { CSSProperties } from "react";
import {
  certificates,
  contactEmail,
  profile,
  projects,
  skillGroups,
  socialLinks,
  type Project,
} from "@/lib/content";
import { CertificateGallery } from "./certificate-gallery";
import { CadDimension } from "./cad-dimension";
import { ClosingRobot } from "./closing-robot";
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

export function About() {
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

/**
 * The hero's tracking frame, on the robot that does the tracking. The frame is
 * placed inside a box that covers the photo exactly, which holds as long as the
 * photo is square and its slot is taller than wide.
 */
function TrackedArea({
  area,
  position = "50%",
}: {
  area: NonNullable<Project["tracked"]>;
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
            {project.tracked && (
              <TrackedArea
                area={project.tracked}
                position={project.imagePosition}
              />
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

export function Projects() {
  const [featured, ...others] = projects;

  return (
    <section id="projects" aria-labelledby="projects-title" className="plain">
      <ScanField className="rings-projects" />
      <div className={section}>
        <h2 id="projects-title" className="section-title">
          Projects
        </h2>
        <ShineArea>
          <FeaturedProject project={featured} />
          <ProjectRow count={others.length}>
            {others.map((project, index) => (
              <ProjectCard
                key={project.id}
                project={project}
                span={spans[index % spans.length]}
              />
            ))}
          </ProjectRow>
        </ShineArea>
      </div>
    </section>
  );
}

export function Skills() {
  const core = skillGroups.flatMap((group) =>
    group.skills.filter((skill) => skill.core),
  );
  const groups = skillGroups.map((group) => ({
    label: group.label,
    skills: group.skills.filter((skill) => !skill.core),
  }));

  return (
    <section id="skills" aria-labelledby="skills-title" className="band">
      <div className={section}>
        <h2 id="skills-title" className="section-title">
          Skills
        </h2>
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

export function Certificates() {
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
        <CertificateGallery certificates={certificates} />
      </div>
    </section>
  );
}

// The first release goes out without the contact form, which cannot send yet.
// It is kept in contact-form.tsx and returns when messages are connected.
export function Contact() {
  const linkedIn = socialLinks.find((link) => link.platform === "linkedin");
  const others = socialLinks.filter((link) => link !== linkedIn);

  return (
    <section
      id="contact"
      aria-labelledby="contact-title"
      className="contact on-violet"
    >
      {/* Around the robot, whose rings are placed with it below. */}
      <ScanField />
      {/* The room below keeps the robot's antenna clear of the links. */}
      <div
        className={`${section} contact-grid grid items-center gap-10 lg:grid-cols-12 lg:gap-14 lg:pb-56`}
      >
        <div className="relative lg:col-span-6">
          <HiddenLetter where="contact" className="contact-letter" />
          <h2 id="contact-title" className="contact-title">
            Let’s talk
          </h2>
          <p className="mt-5 max-w-[42ch] text-lg leading-relaxed lg:text-xl">
            Have a project, a role or a question? Send me an email, or find me
            here.
          </p>
        </div>
        {/* The ways to write to me first, then the other places. */}
        <ul className="grid grid-cols-3 gap-3 lg:col-span-6 lg:gap-4">
          <li className="col-span-3">
            <a
              href={`mailto:${contactEmail}`}
              className="group flex items-center gap-4 rounded-3xl glass glass-violet px-5 py-4 font-semibold max-[359px]:gap-3 max-[359px]:px-4 sm:px-7 lg:py-5"
            >
              <Mail aria-hidden className="size-6 shrink-0" />
              <span className="flex-1">
                <span className="block text-lg sm:text-xl lg:text-2xl">
                  Email me
                </span>
                <span className="block text-sm font-medium max-[359px]:text-xs sm:text-base">
                  {contactEmail}
                </span>
              </span>
              <ArrowUpRight
                aria-hidden
                className="size-6 shrink-0 transition-transform group-hover:translate-x-1 group-hover:-translate-y-1 max-[359px]:hidden"
              />
            </a>
          </li>
          {linkedIn && (
            <li className="col-span-3">
              <a
                href={linkedIn.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-center gap-4 rounded-3xl glass px-5 py-4 text-lg font-semibold max-[359px]:gap-3 max-[359px]:px-4 max-[359px]:text-base sm:px-7 lg:py-5 lg:text-xl"
              >
                <SocialIcon platform={linkedIn.platform} />
                <span className="flex-1">
                  Message me on LinkedIn
                  <span className="sr-only"> (opens in a new tab)</span>
                </span>
                <ArrowUpRight
                  aria-hidden
                  className="size-6 shrink-0 transition-transform group-hover:translate-x-1 group-hover:-translate-y-1"
                />
              </a>
            </li>
          )}
          {others.map((link) => (
            <li key={link.platform}>
              <a
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex h-full flex-col items-center gap-3 rounded-3xl glass px-2 py-5 text-sm font-semibold sm:text-lg lg:py-6"
              >
                <SocialIcon platform={link.platform} />
                <span>
                  {link.label}
                  <span className="sr-only"> (opens in a new tab)</span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      </div>
      <div className="shell">
        <div className="closing">
          <ScanRings className="rings-closing" />
          {/* The robot parks on the tall letters. */}
          <ClosingRobot />
          <p aria-hidden className="closing-name">
            <span>{profile.displayName.first}</span>{" "}
            <span>{profile.displayName.last}</span>
          </p>
        </div>
      </div>
    </section>
  );
}
