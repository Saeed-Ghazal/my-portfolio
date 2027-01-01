"use client";

import { useActionState } from "react";
import { changePassword } from "@/app/admin/actions";
import { FormError, SubmitButton } from "./fields";

const fields = [
  {
    name: "current",
    label: "Current password",
    autoComplete: "current-password",
  },
  { name: "next", label: "New password", autoComplete: "new-password" },
  {
    name: "repeated",
    label: "New password again",
    autoComplete: "new-password",
  },
];

export function PasswordForm({ email }: { email: string }) {
  const [state, action] = useActionState(changePassword, {});

  return (
    <form action={action} className="mt-6 grid gap-5">
      {/* Tells a password manager which account to update. */}
      <input
        type="text"
        name="username"
        value={email}
        readOnly
        hidden
        autoComplete="username"
      />
      {fields.map(({ name, label, autoComplete }) => (
        <div key={name}>
          <label htmlFor={`${name}-password`} className="font-semibold">
            {label}
          </label>
          <input
            id={`${name}-password`}
            name={name}
            type="password"
            required
            maxLength={200}
            autoComplete={autoComplete}
            aria-describedby={name === "next" ? "password-rule" : undefined}
            className="field mt-2"
          />
          {name === "next" && (
            <p id="password-rule" className="mt-2 text-muted">
              At least 12 characters, and not used anywhere else.
            </p>
          )}
        </div>
      ))}
      <FormError>{state.error}</FormError>
      <p role="status" className="font-medium empty:hidden">
        {state.done}
      </p>
      <div>
        <SubmitButton>Change password</SubmitButton>
      </div>
    </form>
  );
}
