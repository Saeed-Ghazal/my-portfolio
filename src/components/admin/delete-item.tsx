import { deleteItem } from "@/app/admin/(protected)/content-actions";
import type { Collection } from "@/lib/validation";
import { DeleteButton } from "./delete-button";

/** Deletes an item of one of the site's lists. */
export function DeleteItem({
  collection,
  id,
  name,
}: {
  collection: Collection;
  id: string;
  name: string;
}) {
  return (
    <DeleteButton
      name={name}
      remove={deleteItem.bind(null, collection, id, true)}
      alternative="To take it off the site only, hide it instead."
    />
  );
}
