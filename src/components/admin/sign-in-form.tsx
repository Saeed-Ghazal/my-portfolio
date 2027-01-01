"use client";

import { useActionState } from "react";
import { signIn } from "@/app/admin/actions";
import { FormError, SubmitButton } from "./fields";

export function SignInForm() {
  const [state, action] = useActionState(signIn, {});

  return (
    <form action={action} className="mt-7 grid gap-5">
      <div>
        <label htmlFor="email" className="font-semibold">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          maxLength={254}
          autoComplete="username"
          className="field mt-2"
        />
      </div>
      <div>
        <label htmlFor="password" className="font-semibold">
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          required
          maxLength={200}
          autoComplete="current-password"
          className="field mt-2"
        />
      </div>
      <FormError>{state.error}</FormError>
      <div>
        <SubmitButton>Continue</SubmitButton>
      </div>
    </form>
  );
}
