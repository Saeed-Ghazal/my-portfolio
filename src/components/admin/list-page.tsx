import Link from "next/link";
import type { Collection } from "@/lib/validation";
import { SortableList, type ListItem } from "./sortable-list";

/** A page with one of the site's lists, and the way to add to it. */
export function ListPage({
  title,
  hint,
  add,
  ...list
}: {
  title: string;
  hint: string;
  /** The text of the button. */
  add: string;
  collection: Collection;
  page: string;
  items: ListItem[];
}) {
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-4xl font-bold tracking-tight">{title}</h1>
        <Link
          href={`${list.page}/new`}
          className="rounded-full glass glass-violet px-6 py-3 font-semibold"
        >
          {add}
        </Link>
      </div>
      <p className="mt-3 max-w-[65ch] text-muted">{hint}</p>
      {list.items.length > 0 ? (
        <SortableList {...list} />
      ) : (
        <p className="mt-8 text-lg">There is nothing here yet.</p>
      )}
    </>
  );
}
