"use client";

import { useFormStatus } from "react-dom";

/**
 * Shows that its form is on its way, and sends it once. A form that is sent by
 * script says so itself, with `pending`.
 */
export function SubmitButton({
  children,
  plain = false,
  pending: sentByScript,
}: {
  children: React.ReactNode;
  plain?: boolean;
  pending?: boolean;
}) {
  const status = useFormStatus();
  const pending = sentByScript ?? status.pending;
  return (
    <button
      type="submit"
      aria-disabled={pending}
      onClick={(event) => {
        if (pending) event.preventDefault();
      }}
      className={`rounded-full glass px-6 py-3 font-semibold aria-disabled:cursor-progress aria-disabled:opacity-70 ${plain ? "" : "glass-violet"}`}
    >
      {children}
    </button>
  );
}

export function FormError({ children }: { children?: string }) {
  return (
    <p role="alert" className="font-medium text-error empty:hidden">
      {children}
    </p>
  );
}

export function CodeField({ id }: { id: string }) {
  return (
    <div>
      <label htmlFor={id} className="font-semibold">
        6-digit code
      </label>
      <input
        id={id}
        name="code"
        required
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={7}
        className="field mt-2 text-xl tracking-[0.3em] tabular-nums"
      />
    </div>
  );
}
