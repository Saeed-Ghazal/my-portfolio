"use client";

import { useActionState, useState } from "react";
import { removeDevice } from "@/app/admin/actions";
import { FormError, SubmitButton } from "./fields";

type Device = { id: string; name: string };

export function DeviceList({ devices }: { devices: Device[] }) {
  const [state, action] = useActionState(removeDevice, {});
  const [asked, setAsked] = useState<string | null>(null);
  const removable = devices.length > 1;

  return (
    <div className="mt-6 grid gap-4">
      <ul className="grid gap-3">
        {devices.map(({ id, name }) => (
          <li key={id} className="rounded-2xl border border-line p-4">
            <div className="flex items-center justify-between gap-4">
              <span className="min-w-0 font-semibold break-words">{name}</span>
              {removable && asked !== id && (
                <button
                  type="button"
                  onClick={() => setAsked(id)}
                  className="rounded-full px-3 py-2 font-semibold text-muted underline-offset-4 hover:underline"
                >
                  Remove
                  <span className="sr-only"> {name}</span>
                </button>
              )}
            </div>
            {asked === id && (
              <form action={action} className="mt-3 grid gap-4">
                <input type="hidden" name="factorId" value={id} />
                <p>
                  Codes from this device will stop working, and you will be
                  signed out everywhere.
                </p>
                <div className="flex flex-wrap gap-3">
                  <SubmitButton>Remove device</SubmitButton>
                  <button
                    type="button"
                    autoFocus
                    onClick={() => setAsked(null)}
                    className="rounded-full glass px-6 py-3 font-semibold"
                  >
                    Keep it
                  </button>
                </div>
              </form>
            )}
          </li>
        ))}
      </ul>
      <FormError>{state.error}</FormError>
    </div>
  );
}
