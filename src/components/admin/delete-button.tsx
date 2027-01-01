"use client";

import { useState, useTransition } from "react";
import type { SaveState } from "@/lib/admin-action";
import { FormError } from "./fields";

export function DeleteButton({
  name,
  remove,
  alternative = "",
}: {
  name: string;
  /** The action, which leaves the page when it worked. */
  remove: () => Promise<SaveState>;
  /** What to do instead, if there is something. */
  alternative?: string;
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
            Delete “{name}” for good? This cannot be undone. {alternative}
          </p>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              aria-disabled={pending}
              onClick={() => {
                if (pending) return;
                start(async () => setState(await remove()));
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
