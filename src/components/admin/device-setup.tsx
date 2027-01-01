"use client";

import { useActionState } from "react";
import { finishSetup, startSetup } from "@/app/admin/actions";
import { CodeField, FormError, SubmitButton } from "./fields";

/** Connects an authenticator app: a name, then its QR code and a first code. */
export function DeviceSetup({ suggestedName }: { suggestedName: string }) {
  const [started, start] = useActionState(startSetup, {});
  const [finished, finish] = useActionState(finishSetup, {});
  const { setup } = started;

  if (!setup)
    return (
      <form action={start} className="mt-6 grid gap-5">
        <div>
          <label htmlFor="device-name" className="font-semibold">
            Name of the device
          </label>
          <input
            id="device-name"
            name="name"
            required
            maxLength={40}
            defaultValue={suggestedName}
            className="field mt-2"
          />
        </div>
        <FormError>{started.error}</FormError>
        <div>
          <SubmitButton>Show the QR code</SubmitButton>
        </div>
      </form>
    );

  return (
    <form action={finish} className="mt-6 grid gap-5">
      <input type="hidden" name="factorId" value={setup.factorId} />
      <p>
        Scan this with an authenticator app, then type the code that the app
        shows.
      </p>
      {/* An SVG in a data: address, which next/image does not take. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={setup.qrCode}
        alt="QR code for the authenticator app"
        width={220}
        height={220}
        className="size-55 rounded-2xl bg-white p-3"
      />
      <details>
        <summary className="cursor-pointer font-semibold">
          Cannot scan it?
        </summary>
        <p className="mt-2 text-muted">Type this key into the app instead:</p>
        <code className="mt-1 block font-mono break-all select-all">
          {setup.secret}
        </code>
      </details>
      <CodeField id="setup-code" />
      <FormError>{finished.error}</FormError>
      <div>
        <SubmitButton>Connect the device</SubmitButton>
      </div>
    </form>
  );
}
