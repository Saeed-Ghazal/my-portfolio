import type { Metadata } from "next";
import { CursorFrame } from "@/components/public/cursor-frame";
import { Hero } from "@/components/public/hero";
import {
  About,
  Certificates,
  Contact,
  Projects,
  Skills,
} from "@/components/public/sections";
import { PuzzleNote } from "@/components/public/puzzle-note";
import { SiteHeader } from "@/components/public/site-header";
import { getSiteContent } from "@/lib/site-content";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default async function Home() {
  const { profile, projects, skillGroups, certificates, socialLinks } =
    await getSiteContent();

  return (
    <>
      <a
        href="#about"
        className="fixed top-3 left-3 z-50 -translate-y-24 rounded-lg bg-mist px-4 py-3 font-semibold text-ink focus:translate-y-0"
      >
        Skip to content
      </a>
      <SiteHeader name={profile.fullName} />
      <main>
        <Hero profile={profile} />
        <About profile={profile} />
        <Projects projects={projects} />
        <Skills skillGroups={skillGroups} />
        <Certificates certificates={certificates} />
        <Contact profile={profile} socialLinks={socialLinks} />
      </main>
      <footer className="border-t border-line">
        <div className="shell flex flex-wrap items-center justify-between gap-4 py-8">
          <p>
            {profile.fullName}, {profile.title}
          </p>
          <a
            href="#top"
            className="rounded-full glass px-5 py-2.5 font-semibold"
          >
            Back to top
          </a>
        </div>
      </footer>
      <PuzzleNote />
      <CursorFrame />
    </>
  );
}
