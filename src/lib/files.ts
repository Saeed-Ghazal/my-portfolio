import { supabaseUrl } from "./supabase/config";

export const BUCKET = "portfolio-public";

/** The database and the bucket refuse anything larger. */
export const MAX_FILE_BYTES = 4 * 1024 * 1024;

/** Uploaded files have no leading slash; the others ship with the site. */
export function isUploaded(path: string) {
  return !path.startsWith("/");
}

/** The address of an image, from the path that the database holds. */
export function fileUrl(path: string) {
  return isUploaded(path)
    ? `${supabaseUrl}/storage/v1/object/public/${BUCKET}/${path}`
    : path;
}
