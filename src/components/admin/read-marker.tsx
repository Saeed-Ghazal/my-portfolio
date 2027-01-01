"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { setRead } from "@/app/admin/(protected)/message-actions";
import type { SaveState } from "@/lib/admin-action";
import { FormError } from "./fields";

/** Marks the message on the page as read, and lets the admin undo that. */
export function ReadMarker({ id, isRead }: { id: string; isRead: boolean }) {
  const [state, setState] = useState<SaveState>({});
  const [pending, start] = useTransition();
  const opened = useRef(false);

  useEffect(() => {
    if (opened.current) return;
    opened.current = true;
    if (!isRead) start(async () => setState(await setRead(id, true)));
  }, [id, isRead]);

  return (
    <div className="grid justify-items-start gap-3">
      <button
        type="button"
        aria-disabled={pending}
        onClick={() => {
          if (pending) return;
          start(async () => setState(await setRead(id, false)));
        }}
        className="rounded-full glass px-6 py-3 font-semibold aria-disabled:opacity-70"
      >
        Mark as unread
      </button>
      <FormError>{state.error}</FormError>
    </div>
  );
}
