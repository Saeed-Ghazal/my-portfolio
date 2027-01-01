"use client";

import {
  startTransition,
  useActionState,
  useEffect,
  useRef,
  type FormEvent,
} from "react";
import type { SaveState } from "@/app/admin/(protected)/content-actions";

/**
 * Sends a form and keeps what was typed: React empties a form that is sent
 * through its `action`, also when the server refused it.
 */
export function useSave(
  action: (state: SaveState, form: FormData) => Promise<SaveState>,
  /** Adds what the fields themselves do not hold. */
  complete?: (form: FormData) => void,
) {
  const [state, send, pending] = useActionState(action, {});
  const form = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.errors)
      form.current
        ?.querySelector<HTMLElement>('[aria-invalid="true"]')
        ?.focus();
  }, [state]);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);
    complete?.(data);
    startTransition(() => send(data));
  }

  return {
    state,
    errors: state.errors ?? {},
    pending,
    formProps: { ref: form, onSubmit, noValidate: true },
  };
}
