"use client";

import { useState, useTransition } from "react";
import {
  deleteItem,
  type SaveState,
} from "@/app/admin/(protected)/content-actions";
import type { Collection } from "@/lib/validation";
import { FormError } from "./fields";

export function DeleteButton({
  collection,
  id,
  name,
}: {
  collection: Collection;
  id: string;
  name: string;
}) {
  const [asked, setAsked] = useState(false);
  const [state, setState] = useState<SaveState>({});
  const [pending, start] = useTransition();

  return (
    <section className="mt-12 max-w-2xl border-t border-line pt-6">
      {!asked ? (
        <button
          type="button"
          onClick={() => setAsked(true)}
          className="rounded-full py-2 font-semibold text-error underline-offset-4 hover:underline"
        >
          Delete “{name}”
        </button>
      ) : (
        <div className="grid gap-4">
          <p>
            Delete “{name}” for good? This cannot be undone. To take it off the
            site only, hide it instead.
          </p>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              aria-disabled={pending}
              onClick={() => {
                if (pending) return;
                start(async () => setState(await deleteItem(collection, id)));
              }}
              className="rounded-full border border-error px-6 py-3 font-semibold text-error aria-disabled:opacity-70"
            >
              {pending ? "Deleting…" : "Delete for good"}
            </button>
            <button
              type="button"
              autoFocus
              onClick={() => setAsked(false)}
              className="rounded-full glass px-6 py-3 font-semibold"
            >
              Keep it
            </button>
          </div>
          <FormError>{state.error}</FormError>
        </div>
      )}
    </section>
  );
}
