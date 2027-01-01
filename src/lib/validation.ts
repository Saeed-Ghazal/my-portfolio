import { z } from "zod";
import { splitTinted } from "@/components/public/tinted";
import { platforms, type SocialPlatform } from "./platforms";

// What the dashboard's forms may save. The limits repeat those of the database,
// to answer with a message beside the field.

export const limits = {
  name: 100,
  intro: 300,
  statement: 400,
  bio: 5000,
  email: 254,
  projectTitle: 120,
  description: 1000,
  imageAlt: 300,
  technology: 40,
  technologies: 12,
  certificateTitle: 200,
  skill: 80,
  linkLabel: 60,
  url: 2048,
} as const;

const text = (limit: number, missing: string) =>
  z
    .string(missing)
    .transform((value) => value.replace(/\r\n?/g, "\n").trim())
    .pipe(
      z.string().min(1, missing).max(limit, `Use at most ${limit} characters.`),
    );

/** An empty field is saved as nothing. */
const optional = <Schema extends z.ZodType>(schema: Schema) =>
  z.preprocess(
    (value) => (typeof value === "string" && !value.trim() ? null : value),
    schema.nullable(),
  );

const httpsUrl = z
  .string("Enter an address.")
  .trim()
  .max(limits.url, "This address is too long.")
  .regex(/^\S*$/, "An address has no spaces.")
  .pipe(
    z.url({
      protocol: /^https$/,
      hostname: z.regexes.domain,
      error: "Enter a full address that starts with https://",
    }),
  );

const checkbox = z.preprocess((value) => value === "on", z.boolean());

/** Words or phrases with commas between them. */
const list = z.string().transform((value) => [
  ...new Set(
    value
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean),
  ),
]);

/** The phrases that cannot be set in color, because the text lacks them. */
function missingAccents(text: string, accents: string[]) {
  const found = new Set(
    splitTinted(text, accents)
      .filter(({ tint }) => tint)
      .map((part) => part.text),
  );
  return accents.filter((accent) => !found.has(accent));
}

export const profileSchema = z
  .object({
    full_name: text(limits.name, "Enter your name."),
    professional_title: text(limits.name, "Enter your title."),
    short_intro: text(limits.intro, "Write a short introduction."),
    short_intro_accents: list,
    statement: text(limits.statement, "Write the large text."),
    statement_accents: list,
    bio: text(limits.bio, "Write something about yourself."),
    contact_email: text(limits.email, "Enter an email address.").pipe(
      z.email("Enter an email address like name@example.com."),
    ),
  })
  .superRefine((profile, context) => {
    for (const field of ["short_intro", "statement"] as const) {
      const missing = missingAccents(
        profile[field],
        profile[`${field}_accents`],
      );
      if (missing.length > 0)
        context.addIssue({
          code: "custom",
          path: [`${field}_accents`],
          message: `The text does not have: ${missing.join(", ")}. Capital letters count.`,
        });
    }
  });

export const projectSchema = z.object({
  title: text(limits.projectTitle, "Enter a title."),
  description: text(limits.description, "Write a description."),
  github_url: httpsUrl,
  demo_url: optional(httpsUrl),
  technologies: list.pipe(
    z
      .array(
        z
          .string()
          .max(
            limits.technology,
            `Each one has at most ${limits.technology} characters.`,
          ),
      )
      .max(limits.technologies, `Use at most ${limits.technologies}.`),
  ),
  image_alt: z
    .string()
    .trim()
    .max(limits.imageAlt, `Use at most ${limits.imageAlt} characters.`),
  image_position: z
    .string()
    .regex(
      /^(100|[1-9]?\d)% (100|[1-9]?\d)%$/,
      "Choose the part of the photo to show.",
    ),
  glow: z
    .string()
    .toLowerCase()
    .regex(/^#[0-9a-f]{6}$/, "Choose a color."),
  is_published: checkbox,
});

export const certificateSchema = z
  .object({
    title: text(limits.certificateTitle, "Enter a title."),
    issuer: text(limits.certificateTitle, "Enter who issued it."),
    description: optional(text(limits.description, "")),
    issued_at: optional(z.iso.date("Enter a date.")),
    expiry_date: optional(z.iso.date("Enter a date.")),
    credential_url: optional(httpsUrl),
    is_published: checkbox,
  })
  .refine(
    ({ issued_at, expiry_date }) =>
      !issued_at || !expiry_date || expiry_date >= issued_at,
    { path: ["expiry_date"], message: "This is before the date of issue." },
  );

/** The image's size in pixels, which the page needs to open it in place. */
export const imageSizeSchema = z.object({
  file_width: z.coerce.number().int().min(1).max(20000),
  file_height: z.coerce.number().int().min(1).max(20000),
});

export const skillIcons = [
  "brain",
  "network",
  "vision",
  "language",
  "chart",
  "robot",
  "simulation",
] as const;

export const skillSchema = z.object({
  name: text(limits.skill, "Enter a name."),
  group_label: text(limits.skill, "Enter a group."),
  is_core: checkbox,
  /** One of the drawn icons, or a logo of its own. */
  picture: z.enum(["logo", ...skillIcons], "Choose a picture."),
  is_published: checkbox,
});

export const socialLinkSchema = z.object({
  platform: z.enum(
    Object.keys(platforms) as SocialPlatform[],
    "Choose a platform.",
  ),
  label: text(limits.linkLabel, "Enter a label."),
  url: httpsUrl,
  is_active: checkbox,
});

export const collectionSchema = z.enum([
  "projects",
  "certificates",
  "skills",
  "social_links",
]);
export type Collection = z.infer<typeof collectionSchema>;
