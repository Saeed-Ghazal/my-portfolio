import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import {
  snapshot,
  type Certificate,
  type Project,
  type SiteContent,
  type Skill,
  type SkillGroup,
  type SkillIcon,
  type SocialLink,
} from "./content";
import { fileUrl } from "./files";
import { supabaseKey as key, supabaseUrl as url } from "./supabase/config";

/** Marks everything that shows the site's content, to refresh it at once. */
export const CONTENT_TAG = "content";

// While the live site runs, a failed refresh must reach Next.js, which then
// keeps the page it has. A build or a local server has no page to keep.
const hasPageToKeep =
  process.env.NODE_ENV === "production" &&
  process.env.NEXT_PHASE !== "phase-production-build";

const day = 60 * 60 * 24;

/** The published content from Supabase, as an anonymous visitor sees it. */
export async function getSiteContent(): Promise<SiteContent> {
  "use cache";
  cacheTag(CONTENT_TAG);

  if (!url || !key) {
    cacheLife("max");
    return snapshot;
  }
  try {
    const content = await readContent();
    // A change in the dashboard refreshes the page at once. Should it arrive
    // while Next.js is still making the page, the old content is kept: the
    // regular refresh then puts that right within minutes. The content hardly
    // ever expires, so the page outlives a long database outage.
    cacheLife({ stale: 300, revalidate: 5 * 60, expire: 365 * day });
    return content;
  } catch (error) {
    if (hasPageToKeep) throw error;
    console.error("Using the built-in content:", error);
    cacheLife({ stale: 300, revalidate: 60, expire: 365 * day });
    return snapshot;
  }
}

async function readContent(): Promise<SiteContent> {
  const [[profile], projects, certificates, skills, socialLinks] =
    await Promise.all([
      read<ProfileRow>(
        "profile",
        "full_name,professional_title,short_intro,short_intro_accents,statement,statement_accents,bio,contact_email,avatar_path",
      ),
      read<ProjectRow>(
        "projects",
        "id,title,description,github_url,demo_url,image_path,image_alt,image_position,glow,video_path,video_label,technologies",
        "is_published",
      ),
      read<CertificateRow>(
        "certificates",
        "id,title,issuer,description,file_path,file_width,file_height",
        "is_published",
      ),
      read<SkillRow>(
        "skills",
        "name,group_label,is_core,logo_path,icon",
        "is_published",
      ),
      read<SocialLink>("social_links", "platform,label,url", "is_active"),
    ]);
  if (!profile) throw new Error("Supabase has no profile row");

  return {
    profile: {
      fullName: profile.full_name,
      title: profile.professional_title,
      shortIntro: profile.short_intro,
      shortIntroAccents: profile.short_intro_accents,
      statement: profile.statement,
      statementAccents: profile.statement_accents,
      bio: profile.bio,
      contactEmail: profile.contact_email,
      portrait: profile.avatar_path
        ? fileUrl(profile.avatar_path)
        : snapshot.profile.portrait,
    },
    projects: projects.map(toProject),
    certificates: certificates.map(toCertificate),
    skillGroups: groupSkills(skills),
    socialLinks,
  };
}

/**
 * Reads a table through Supabase's REST interface. Row level security already
 * hides what is not public; `visible` asks for the same thing once more.
 */
async function read<Row>(
  table: string,
  columns: string,
  visible?: "is_published" | "is_active",
): Promise<Row[]> {
  const query = new URLSearchParams({ select: columns });
  if (visible) {
    query.set(visible, "is.true");
    query.set("order", "sort_order,created_at,id");
  }
  const response = await fetch(`${url}/rest/v1/${table}?${query}`, {
    headers: { apikey: key! },
    // getSiteContent is what gets cached. Caching this too would let a new build
    // reuse the answers of an earlier one.
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok)
    throw new Error(`Supabase answered ${response.status} for ${table}`);
  return response.json();
}

// The database allows no published project or certificate without its image.

type ProfileRow = {
  full_name: string;
  professional_title: string;
  short_intro: string;
  short_intro_accents: string[];
  statement: string;
  statement_accents: string[];
  bio: string;
  contact_email: string;
  avatar_path: string | null;
};

type ProjectRow = {
  id: string;
  title: string;
  description: string;
  github_url: string;
  demo_url: string | null;
  image_path: string;
  image_alt: string;
  image_position: string | null;
  glow: string | null;
  video_path: string | null;
  video_label: string | null;
  technologies: string[];
};

type CertificateRow = {
  id: string;
  title: string;
  issuer: string;
  description: string | null;
  file_path: string;
  file_width: number;
  file_height: number;
};

type SkillRow = {
  name: string;
  group_label: string;
  is_core: boolean;
  logo_path: string | null;
  icon: SkillIcon | null;
};

function toProject(row: ProjectRow): Project {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    githubUrl: row.github_url,
    demoUrl: row.demo_url ?? undefined,
    image: fileUrl(row.image_path),
    imageAlt: row.image_alt,
    imagePosition: row.image_position ?? undefined,
    glow: row.glow ?? undefined,
    video:
      row.video_path && row.video_label
        ? { src: row.video_path, label: row.video_label }
        : undefined,
    technologies: row.technologies,
  };
}

function toCertificate(row: CertificateRow): Certificate {
  return {
    id: row.id,
    title: row.title,
    issuer: row.issuer,
    detail: row.description,
    image: fileUrl(row.file_path),
    imageHeight: Math.round((1600 * row.file_height) / row.file_width),
  };
}

/** Groups come in the order of their first skill. */
function groupSkills(rows: SkillRow[]): SkillGroup[] {
  const groups = new Map<string, Skill[]>();
  for (const row of rows) {
    const skills = groups.get(row.group_label) ?? [];
    groups.set(row.group_label, skills);
    skills.push({
      name: row.name,
      core: row.is_core,
      ...(row.logo_path
        ? { logo: fileUrl(row.logo_path) }
        : { icon: row.icon ?? "brain" }),
    });
  }
  return Array.from(groups, ([label, skills]) => ({ label, skills }));
}
