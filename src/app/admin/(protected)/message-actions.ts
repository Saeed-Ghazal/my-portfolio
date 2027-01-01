"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { asAdmin, GONE, UNAVAILABLE, type SaveState } from "@/lib/admin-action";

const PAGE = "/admin/messages";

// A request can make up these values, so their types are checked again.

/** Opening a message marks it as read. Marking it unread returns to the list. */
export async function setRead(id: string, read: boolean): Promise<SaveState> {
  return asAdmin(async ({ supabase }) => {
    const isRead = z.boolean().parse(read);
    const { data, error } = await supabase
      .from("messages")
      .update({ is_read: isRead })
      .eq("id", z.uuid().parse(id))
      .select("id");
    if (error) {
      console.error("Marking a message failed:", error.code);
      return { error: UNAVAILABLE };
    }
    if (data.length === 0) return { error: GONE };
    if (!isRead) redirect(PAGE);
    refresh();
    return {};
  });
}

export async function deleteMessage(id: string): Promise<SaveState> {
  return asAdmin(async ({ supabase }) => {
    const { error } = await supabase
      .from("messages")
      .delete()
      .eq("id", z.uuid().parse(id))
      .select("id");
    if (error) {
      console.error("Deleting a message failed:", error.code);
      return { error: UNAVAILABLE };
    }
    redirect(PAGE);
  });
}
