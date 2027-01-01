"use client";

import { useEffect, useRef, useState } from "react";
import {
  checkContact,
  contactLimits,
  type ContactErrors,
  type ContactField,
} from "@/lib/contact";
import { createTurnstileCheck } from "./turnstile-check";

const inputs = [
  { name: "name", label: "Name", type: "text", autoComplete: "name" },
  {
    name: "email",
    label: "Email",
    type: "email",
    autoComplete: "email",
  },
] as const;

type Status = "idle" | "sending" | "sent" | "failed" | "limited";

function readForm(form: HTMLFormElement) {
  const data = new FormData(form);
  const value = (field: string) => String(data.get(field) ?? "").trim();
  return {
    name: value("name"),
    email: value("email"),
    message: value("message"),
    website: value("website"),
  };
}

/** Sends the message through /api/contact, which keeps it for the owner. */
export function ContactForm({
  email,
  siteKey,
}: {
  email: string;
  siteKey: string;
}) {
  const [errors, setErrors] = useState<ContactErrors>({});
  const [status, setStatus] = useState<Status>("idle");
  const checkSlot = useRef<HTMLDivElement>(null);
  const check = useRef<ReturnType<typeof createTurnstileCheck>>(null);
  // Stays the same when an unchanged message is tried again, so the owner
  // does not get it twice.
  const submissionId = useRef("");

  useEffect(() => {
    if (!checkSlot.current) return;
    const created = createTurnstileCheck(checkSlot.current, siteKey);
    check.current = created;
    return () => created.remove();
  }, [siteKey]);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === "sending") return;
    const form = event.currentTarget;
    const values = readForm(form);
    const found = checkContact(values);
    setErrors(found);
    const firstInvalid = Object.keys(found)[0];
    if (firstInvalid) {
      setStatus("idle");
      form.querySelector<HTMLElement>(`[name="${firstInvalid}"]`)?.focus();
      return;
    }

    setStatus("sending");
    submissionId.current ||= crypto.randomUUID();
    let result: Status = "failed";
    try {
      const token = await check.current?.takeToken();
      if (token) {
        const response = await fetch("/api/contact", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...values,
            token,
            submissionId: submissionId.current,
          }),
        });
        if (response.ok) result = "sent";
        else if (response.status === 429) result = "limited";
      }
    } catch {
      // Offline, for example. The form says that the message was not sent.
    }
    check.current?.renew();
    if (result === "sent") {
      form.reset();
      submissionId.current = "";
    }
    setStatus(result);
  }

  // A shown error goes away as soon as its field is corrected.
  function onInput(event: React.FormEvent<HTMLFormElement>) {
    submissionId.current = "";
    setStatus("idle");
    const field = (event.target as HTMLInputElement).name as ContactField;
    if (!errors[field]) return;
    const found = checkContact(readForm(event.currentTarget));
    setErrors({ ...errors, [field]: found[field] });
  }

  const fieldProps = (field: ContactField) => ({
    id: `contact-${field}`,
    name: field,
    required: true,
    maxLength: contactLimits[field],
    readOnly: status === "sending",
    "aria-invalid": Boolean(errors[field]),
    "aria-describedby": errors[field] ? `contact-${field}-error` : undefined,
    className: "field mt-2",
  });

  const error = (field: ContactField) =>
    errors[field] && (
      <p id={`contact-${field}-error`} className="mt-2 font-medium text-error">
        {errors[field]}
      </p>
    );

  return (
    <form
      onSubmit={onSubmit}
      onInput={onInput}
      onFocus={() => check.current?.start()}
      noValidate
      className="grid gap-5 sm:grid-cols-2"
    >
      {inputs.map((input) => (
        <div key={input.name}>
          <label htmlFor={`contact-${input.name}`} className="font-semibold">
            {input.label}
          </label>
          <input
            {...fieldProps(input.name)}
            type={input.type}
            autoComplete={input.autoComplete}
          />
          {error(input.name)}
        </div>
      ))}
      <div className="sm:col-span-2">
        <label htmlFor="contact-message" className="font-semibold">
          Message
        </label>
        <textarea {...fieldProps("message")} rows={6} />
        {error("message")}
      </div>
      {/* Bots fill in every field they find; people never reach this one. */}
      <div aria-hidden className="absolute -left-[999rem]">
        <label htmlFor="contact-website">Leave this empty</label>
        <input
          id="contact-website"
          name="website"
          tabIndex={-1}
          autoComplete="off"
        />
      </div>
      <div className="sm:col-span-2">
        <div ref={checkSlot} className="turnstile-slot" />
        <button
          type="submit"
          aria-disabled={status === "sending"}
          className="rounded-full glass glass-violet px-7 py-3.5 font-semibold aria-disabled:cursor-progress aria-disabled:opacity-70"
        >
          {status === "sending" ? "Sending…" : "Send message"}
        </button>
        <div role="status" className="contact-status mt-4">
          {status === "sent" && (
            <p className="max-w-prose font-medium">
              Thank you. Your message was sent.
            </p>
          )}
          {status === "limited" && (
            <p className="max-w-prose">
              Too many messages were sent, so this one was not. Please try again
              later, or write to{" "}
              <span className="font-semibold break-words">{email}</span>.
            </p>
          )}
          {status === "failed" && (
            <p className="max-w-prose">
              Your message was not sent. Please try again, or write to{" "}
              <span className="font-semibold break-words">{email}</span>.
            </p>
          )}
        </div>
      </div>
    </form>
  );
}
