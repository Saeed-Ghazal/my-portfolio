"use server";

import { updateTag } from "next/cache";
import { redirect, unstable_rethrow } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { CONTENT_TAG } from "@/lib/site-content";
import { discardImage, storeImage, type Folder } from "@/lib/storage";
import {
  certificateSchema,
  collectionSchema,
  imageSizeSchema,
  profileSchema,
  projectSchema,
  skillSchema,
  socialLinkSchema,
  type Collection,
} from "@/lib/validation";

export type SaveState = {
  /** Shown beside the save button. */
  error?: string;
  /** Shown beside each field, by its name. */
  errors?: Record<string, string>;
  saved?: string;
};

type Admin = Awaited<ReturnType<typeof requireAdmin>>;
type Values = Record<string, unknown>;

const UNAVAILABLE =
  "The database could not be reached. Nothing was saved. Please try again in a few minutes.";
const GONE = "This is no longer there. Go back to the list.";
const LIVE = "Saved. The site shows it now.";
const DRAFT = "Saved. It is hidden from the site.";

const collections = {
  projects: {
    visible: "is_published",
    image: "image_path",
    page: "/admin/projects",
  },
  certificates: {
    visible: "is_published",
    image: "file_path",
    page: "/admin/certificates",
  },
  skills: {
    visible: "is_published",
    image: "logo_path",
    page: "/admin/skills",
  },
  social_links: { visible: "is_active", image: null, page: "/admin/social" },
} as const;

/** Every action below runs its work through this check. */
async function asAdmin(
  work: (admin: Admin) => Promise<SaveState>,
): Promise<SaveState> {
  let admin: Admin;
  try {
    admin = await requireAdmin();
  } catch (error) {
    // The redirect to the sign-in.
    unstable_rethrow(error);
    return { error: UNAVAILABLE };
  }
  return work(admin);
}

/** What the database refused, in words. */
function explain(error: { code?: string; message: string }): SaveState {
  const { code, message } = error;
  if (code === "23505") return { error: "There is already one of these." };
  if (code === "23514" && message.includes("published_has_image"))
    return {
      error: message.includes("projects")
        ? "It needs an image and a description of the image before it can be published."
        : "It needs an image before it can be published.",
    };
  if (code === "23514" && message.includes("skills_one_picture"))
    return { errors: { image: "Choose an image for the logo." } };
  console.error("Saving failed:", code, message);
  if (code?.startsWith("23"))
    return { error: "The database did not accept this. Nothing was saved." };
  return { error: UNAVAILABLE };
}

function check<Schema extends z.ZodType>(
  schema: Schema,
  form: FormData,
):
  | { values: z.output<Schema>; invalid?: undefined }
  | { invalid: SaveState; values?: undefined } {
  const result = schema.safeParse(Object.fromEntries(form));
  if (result.success) return { values: result.data };
  const errors: Record<string, string> = {};
  for (const issue of result.error.issues)
    errors[String(issue.path[0])] ??= issue.message;
  return { invalid: { errors } };
}

function chosenImage(form: FormData) {
  const file = form.get("image");
  return file instanceof File && file.size > 0 ? file : null;
}

function readId(form: FormData) {
  const id = form.get("id");
  return id ? z.uuid().parse(id) : null;
}

/**
 * Saves with a new image, if there is one: the image first, then the record,
 * then the image it replaces is deleted.
 */
async function saveWithImage(
  { supabase }: Admin,
  {
    folder,
    image,
    column,
    oldPath,
    values,
  }: {
    folder: Folder;
    image: File | null;
    column: string;
    oldPath: string | null;
    values: Values;
  },
  write: (values: Values) => PromiseLike<{
    data: unknown[] | null;
    error: { code?: string; message: string } | null;
  }>,
): Promise<SaveState | null> {
  let newPath: string | undefined;
  if (image) {
    const stored = await storeImage(supabase, folder, image);
    if ("refused" in stored) return { errors: { image: stored.refused } };
    if ("failed" in stored)
      return { error: "The image could not be stored. Nothing was saved." };
    newPath = stored.path;
  }
  const row: Values = newPath ? { ...values, [column]: newPath } : values;

  const { data, error } = await write(row);
  if (error || !data?.length) {
    await discardImage(supabase, newPath);
    return error ? explain(error) : { error: GONE };
  }
  updateTag(CONTENT_TAG);
  if (column in row && row[column] !== oldPath)
    await discardImage(supabase, oldPath);
  return null;
}

/** Changes an item of a list, or adds one at its end. */
async function saveItem(
  admin: Admin,
  collection: Collection,
  form: FormData,
  values: Values,
  image: File | null = null,
): Promise<SaveState> {
  const { supabase } = admin;
  const { visible, image: column, page } = collections[collection];
  const id = readId(form);

  let oldPath: string | null = null;
  if (id && column) {
    const { data, error } = await supabase
      .from(collection)
      .select(column)
      .eq("id", id)
      .maybeSingle<Record<string, string | null>>();
    if (error) return explain(error);
    if (!data) return { error: GONE };
    oldPath = data[column];
  }

  let sortOrder = 0;
  if (!id) {
    const { data, error } = await supabase
      .from(collection)
      .select("sort_order")
      .order("sort_order", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error) return explain(error);
    if (data) sortOrder = data.sort_order + 1;
  }

  const write = (row: Values) =>
    id
      ? supabase.from(collection).update(row).eq("id", id).select("id")
      : supabase
          .from(collection)
          .insert({ ...row, sort_order: sortOrder })
          .select("id");

  const problem = await saveWithImage(
    admin,
    {
      // Social links have no image, so nothing is stored under their name.
      folder: collection as Folder,
      image: column ? image : null,
      column: column ?? "",
      oldPath,
      values,
    },
    write,
  );
  if (problem) return problem;
  if (!id) redirect(page);
  return { saved: values[visible] ? LIVE : DRAFT };
}

export async function saveProfile(
  _: SaveState,
  form: FormData,
): Promise<SaveState> {
  return asAdmin(async (admin) => {
    const { values, invalid } = check(profileSchema, form);
    if (invalid) return invalid;
    const { supabase } = admin;
    const { data, error } = await supabase
      .from("profile")
      .select("id, avatar_path")
      .single();
    if (error) return explain(error);

    const problem = await saveWithImage(
      admin,
      {
        folder: "profile",
        image: chosenImage(form),
        column: "avatar_path",
        oldPath: data.avatar_path,
        values,
      },
      (row) =>
        supabase.from("profile").update(row).eq("id", data.id).select("id"),
    );
    return problem ?? { saved: LIVE };
  });
}

export async function saveProject(
  _: SaveState,
  form: FormData,
): Promise<SaveState> {
  return asAdmin(async (admin) => {
    const { values, invalid } = check(projectSchema, form);
    if (invalid) return invalid;
    return saveItem(admin, "projects", form, values, chosenImage(form));
  });
}

export async function saveCertificate(
  _: SaveState,
  form: FormData,
): Promise<SaveState> {
  return asAdmin(async (admin) => {
    const { values, invalid } = check(certificateSchema, form);
    if (invalid) return invalid;
    const image = chosenImage(form);
    if (!image) return saveItem(admin, "certificates", form, values);
    const size = check(imageSizeSchema, form);
    if (size.invalid)
      return { errors: { image: "This image could not be measured." } };
    return saveItem(
      admin,
      "certificates",
      form,
      { ...values, ...size.values },
      image,
    );
  });
}

export async function saveSkill(
  _: SaveState,
  form: FormData,
): Promise<SaveState> {
  return asAdmin(async (admin) => {
    const { values, invalid } = check(skillSchema, form);
    if (invalid) return invalid;
    const { picture, ...skill } = values;
    return picture === "logo"
      ? saveItem(
          admin,
          "skills",
          form,
          { ...skill, icon: null },
          chosenImage(form),
        )
      : saveItem(admin, "skills", form, {
          ...skill,
          icon: picture,
          logo_path: null,
        });
  });
}

export async function saveSocialLink(
  _: SaveState,
  form: FormData,
): Promise<SaveState> {
  return asAdmin(async (admin) => {
    const { values, invalid } = check(socialLinkSchema, form);
    if (invalid) return invalid;
    return saveItem(admin, "social_links", form, values);
  });
}

// The actions below are called with plain values, which a request can make up
// as well, so their types are checked again.

export async function setVisible(
  collection: Collection,
  id: string,
  visible: boolean,
): Promise<SaveState> {
  return asAdmin(async ({ supabase }) => {
    const list = collectionSchema.parse(collection);
    const { data, error } = await supabase
      .from(list)
      .update({ [collections[list].visible]: z.boolean().parse(visible) })
      .eq("id", z.uuid().parse(id))
      .select("id");
    if (error) return explain(error);
    if (data.length === 0) return { error: GONE };
    updateTag(CONTENT_TAG);
    return { saved: visible ? LIVE : DRAFT };
  });
}

export async function saveOrder(
  collection: Collection,
  ids: string[],
): Promise<SaveState> {
  return asAdmin(async ({ supabase }) => {
    const { error } = await supabase.rpc("set_order", {
      collection: collectionSchema.parse(collection),
      ids: z.array(z.uuid()).max(500).parse(ids),
    });
    if (error?.code === "P0001")
      return { error: "The list has changed. Load the page again." };
    if (error) return explain(error);
    updateTag(CONTENT_TAG);
    return { saved: "Saved. The site shows this order now." };
  });
}

export async function deleteItem(
  collection: Collection,
  id: string,
): Promise<SaveState> {
  return asAdmin(async ({ supabase }) => {
    const list = collectionSchema.parse(collection);
    const { image, page } = collections[list];
    const { data, error } = await supabase
      .from(list)
      .delete()
      .eq("id", z.uuid().parse(id))
      .select();
    if (error) return explain(error);
    updateTag(CONTENT_TAG);
    if (image) await discardImage(supabase, data[0]?.[image]);
    redirect(page);
  });
}
