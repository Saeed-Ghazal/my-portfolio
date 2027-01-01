"use client";

import { useActionState } from "react";
import { confirmCode } from "@/app/admin/actions";
import { CodeField, FormError, SubmitButton } from "./fields";

export function CodeForm() {
  const [state, action] = useActionState(confirmCode, {});

  return (
    <form action={action} className="mt-7 grid gap-5">
      <CodeField id="code" />
      <FormError>{state.error}</FormError>
      <div>
        <SubmitButton>Sign in</SubmitButton>
      </div>
    </form>
  );
}
