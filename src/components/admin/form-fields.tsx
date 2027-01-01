"use client";

import {
  useId,
  type ComponentProps,
  type ReactNode,
  type SelectHTMLAttributes,
} from "react";
import type { SaveState } from "@/app/admin/(protected)/content-actions";
import { SubmitButton } from "./fields";

type Extras = { label: string; hint?: ReactNode; error?: string };

/** What every kind of field has around it. */
function useField({ label, hint, error }: Extras) {
  const id = useId();
  const described = [hint && `${id}-hint`, error && `${id}-error`]
    .filter(Boolean)
    .join(" ");
  return {
    control: {
      id,
      "aria-invalid": error ? true : undefined,
      "aria-describedby": described || undefined,
    },
    above: (
      <label htmlFor={id} className="font-semibold">
        {label}
      </label>
    ),
    below: (
      <>
        {hint && (
          <p id={`${id}-hint`} className="mt-2 text-muted">
            {hint}
          </p>
        )}
        {error && (
          <p id={`${id}-error`} className="mt-2 font-medium text-error">
            {error}
          </p>
        )}
      </>
    ),
  };
}

export function TextField({
  label,
  hint,
  error,
  ...input
}: Extras & ComponentProps<"input">) {
  const { control, above, below } = useField({ label, hint, error });
  return (
    <div>
      {above}
      <input {...input} {...control} className="field mt-2" />
      {below}
    </div>
  );
}

export function TextArea({
  label,
  hint,
  error,
  ...area
}: Extras & ComponentProps<"textarea">) {
  const { control, above, below } = useField({ label, hint, error });
  return (
    <div>
      {above}
      <textarea
        {...area}
        {...control}
        className="field mt-2 field-sizing-content min-h-24 resize-y"
      />
      {below}
    </div>
  );
}

export function SelectField({
  label,
  hint,
  error,
  options,
  ...select
}: Extras &
  SelectHTMLAttributes<HTMLSelectElement> & {
    options: { value: string; label: string }[];
  }) {
  const { control, above, below } = useField({ label, hint, error });
  return (
    <div>
      {above}
      <select {...select} {...control} className="field mt-2">
        {options.map(({ value, label }) => (
          <option key={value} value={value} className="bg-bg text-text">
            {label}
          </option>
        ))}
      </select>
      {below}
    </div>
  );
}

export function Checkbox({
  label,
  hint,
  ...input
}: Extras & ComponentProps<"input">) {
  const id = useId();
  return (
    <div className="flex gap-3">
      <input
        {...input}
        id={id}
        type="checkbox"
        aria-describedby={hint ? `${id}-hint` : undefined}
        className="mt-1 size-5 shrink-0 accent-violet"
      />
      <div>
        <label htmlFor={id} className="font-semibold">
          {label}
        </label>
        {hint && (
          <p id={`${id}-hint`} className="text-muted">
            {hint}
          </p>
        )}
      </div>
    </div>
  );
}

/** The save button, and what became of the last save. */
export function SaveBar({
  state,
  pending,
  children = "Save",
}: {
  state: SaveState;
  pending: boolean;
  children?: string;
}) {
  const message = pending
    ? "Saving…"
    : state.errors
      ? "Nothing was saved yet. Check the marked fields."
      : (state.error ?? state.saved);
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
      <SubmitButton pending={pending}>{children}</SubmitButton>
      <p
        role="status"
        className={`font-medium ${!pending && (state.error || state.errors) ? "text-error" : ""}`}
      >
        {message}
      </p>
    </div>
  );
}
