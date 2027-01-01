import "server-only";
import { randomUUID } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { BUCKET, isUploaded, MAX_FILE_BYTES } from "./files";

export type Folder = "profile" | "projects" | "certificates" | "skills";

/** Recognizes an image by its first bytes: names and types can be made up. */
function imageType(bytes: Uint8Array) {
  const text = (from: number, to: number) =>
    String.fromCharCode(...bytes.subarray(from, to));
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff)
    return { extension: "jpg", contentType: "image/jpeg" };
  if (text(0, 8) === "\x89PNG\r\n\x1a\n")
    return { extension: "png", contentType: "image/png" };
  if (text(0, 4) === "RIFF" && text(8, 12) === "WEBP")
    return { extension: "webp", contentType: "image/webp" };
  return null;
}

/** Stores an image under a random name and returns its path. */
export async function storeImage(
  supabase: SupabaseClient,
  folder: Folder,
  file: File,
): Promise<{ path: string } | { refused: string } | { failed: true }> {
  if (file.size > MAX_FILE_BYTES)
    return { refused: "The image is larger than 4 MB." };
  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = imageType(bytes);
  if (!type) return { refused: "Use a JPEG, PNG or WebP image." };

  const path = `${folder}/${randomUUID()}.${type.extension}`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, bytes, {
    contentType: type.contentType,
    // A file never changes: a new one gets a new name.
    cacheControl: "31536000",
  });
  if (!error) return { path };
  console.error("Storing an image failed:", error.message);
  return { failed: true };
}

/** Deletes an uploaded file that nothing uses any more. */
export async function discardImage(
  supabase: SupabaseClient,
  path: string | null | undefined,
) {
  if (!path || !isUploaded(path)) return;
  const { data, error } = await supabase.storage.from(BUCKET).remove([path]);
  if (error || data.length === 0)
    console.error("A file is left in storage:", path, error?.message ?? "");
}
