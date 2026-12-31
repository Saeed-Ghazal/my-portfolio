"use client";

import { useState } from "react";

type Field = "name" | "email" | "message";
type Errors = Partial<Record<Field, string>>;

const inputs = [
  { name: "name", label: "Name", type: "text", autoComplete: "name", max: 100 },
  {
    name: "email",
    label: "Email",
    type: "email",
    autoComplete: "email",
    max: 254,
  },
] as const;

function validate(data: FormData): Errors {
  const value = (field: Field) => String(data.get(field) ?? "").trim();
  const errors: Errors = {};
  if (!value("name")) errors.name = "Enter your name.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value("email")))
    errors.email = "Enter an email address like name@example.com.";
  if (!value("message")) errors.message = "Write a message.";
  return errors;
}

// Not on the page yet: nothing is sent or stored until Phase 5.
export function ContactForm({ fallbackUrl }: { fallbackUrl: string }) {
  const [errors, setErrors] = useState<Errors>({});
  const [checked, setChecked] = useState(false);

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const found = validate(new FormData(form));
    setErrors(found);
    const firstInvalid = Object.keys(found)[0];
    setChecked(!firstInvalid);
    if (firstInvalid)
      form.querySelector<HTMLElement>(`[name="${firstInvalid}"]`)?.focus();
  }

  // A shown error goes away as soon as its field is corrected.
  function onInput(event: React.FormEvent<HTMLFormElement>) {
    setChecked(false);
    const field = (event.target as HTMLInputElement).name as Field;
    if (!errors[field]) return;
    const found = validate(new FormData(event.currentTarget));
    setErrors({ ...errors, [field]: found[field] });
  }

  const fieldProps = (field: Field) => ({
    id: `contact-${field}`,
    name: field,
    required: true,
    "aria-invalid": Boolean(errors[field]),
    "aria-describedby": errors[field] ? `contact-${field}-error` : undefined,
    className: "field mt-2",
  });

  const error = (field: Field) =>
    errors[field] && (
      <p id={`contact-${field}-error`} className="mt-2 font-medium text-error">
        {errors[field]}
      </p>
    );

  return (
    <form
      onSubmit={onSubmit}
      onInput={onInput}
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
            maxLength={input.max}
          />
          {error(input.name)}
        </div>
      ))}
      <div className="sm:col-span-2">
        <label htmlFor="contact-message" className="font-semibold">
          Message
        </label>
        <textarea {...fieldProps("message")} rows={6} maxLength={5000} />
        {error("message")}
      </div>
      <div className="sm:col-span-2">
        <button
          type="submit"
          className="rounded-full glass glass-violet px-7 py-3.5 font-semibold"
        >
          Send message
        </button>
        <div role="status" className="contact-status mt-4">
          {checked && (
            <p className="max-w-prose">
              Your message was not sent: this form isn&apos;t connected yet.{" "}
              <a
                href={fallbackUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold underline underline-offset-4"
              >
                Message me on LinkedIn
              </a>{" "}
              instead.
            </p>
          )}
        </div>
      </div>
    </form>
  );
}
