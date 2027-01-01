import "server-only";
import { unstable_rethrow } from "next/navigation";
import { requireAdmin } from "./auth";

export type SaveState = {
  /** Shown beside the save button. */
  error?: string;
  /** Shown beside each field, by its name. */
  errors?: Record<string, string>;
  saved?: string;
};

export type Admin = Awaited<ReturnType<typeof requireAdmin>>;

export const UNAVAILABLE =
  "The database could not be reached. Nothing was saved. Please try again in a few minutes.";
export const GONE = "This is no longer there. Go back to the list.";

/** Every admin action that changes something runs its work through this check. */
export async function asAdmin(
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
