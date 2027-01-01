import "server-only";
import type { PostgrestError } from "@supabase/supabase-js";
import { notFound } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "./auth";
import type { Collection } from "./validation";

type Answer<Row> = PromiseLike<{
  data: Row | null;
  error: PostgrestError | null;
}>;

/** A failed read goes to the admin's error page. */
export async function read<Row>(query: Answer<Row>) {
  const { data, error } = await query;
  if (error) throw new Error(`Supabase could not read: ${error.code}`);
  return data;
}

/** All items of a list, hidden ones too, in the site's order. */
export async function readList<Row>(collection: Collection, columns: string) {
  const { supabase } = await requireAdmin();
  const rows = await read(
    supabase
      .from(collection)
      .select(columns)
      .order("sort_order")
      .order("created_at")
      .order("id")
      .returns<Row[]>(),
  );
  return rows ?? [];
}

/** The item that an address names, or null for the address of a new one. */
export async function readItem<Row>(
  collection: Collection,
  columns: string,
  id: string,
) {
  const { supabase } = await requireAdmin();
  if (id === "new") return null;
  if (!z.uuid().safeParse(id).success) notFound();
  const row = await read(
    supabase.from(collection).select(columns).eq("id", id).maybeSingle<Row>(),
  );
  return row ?? notFound();
}
