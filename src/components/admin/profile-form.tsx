"use client";

import Image from "next/image";
import { useState } from "react";
import { saveProfile } from "@/app/admin/(protected)/content-actions";
import { TrackerFrame } from "@/components/public/face-tracker";
import { splitTinted } from "@/components/public/tinted";
import { limits } from "@/lib/validation";
import { SaveBar, TextArea, TextField } from "./form-fields";
import { addImage, ImageField } from "./image-field";
import type { PreparedImage } from "./prepare-image";
import { useSave } from "./use-save";

export type ProfileValues = {
  full_name: string;
  professional_title: string;
  short_intro: string;
  short_intro_accents: string[];
  statement: string;
  statement_accents: string[];
  bio: string;
  contact_email: string;
};

export function ProfileForm({
  profile,
  portrait,
}: {
  profile: ProfileValues;
  portrait: string;
}) {
  const [image, setImage] = useState<PreparedImage | null>(null);
  const { state, errors, pending, formProps } = useSave(saveProfile, (form) =>
    addImage(form, image),
  );

  return (
    <form {...formProps} className="mt-8 grid max-w-2xl gap-6">
      <TextField
        label="Name"
        name="full_name"
        defaultValue={profile.full_name}
        maxLength={limits.name}
        autoComplete="off"
        error={errors.full_name}
      />
      <TextField
        label="Title"
        name="professional_title"
        defaultValue={profile.professional_title}
        maxLength={limits.name}
        error={errors.professional_title}
      />
      <TintedText
        label="Short introduction"
        hint="At the top of the page."
        name="short_intro"
        text={profile.short_intro}
        accents={profile.short_intro_accents}
        limit={limits.intro}
        errors={errors}
      />
      <TintedText
        label="Large text in About me"
        name="statement"
        text={profile.statement}
        accents={profile.statement_accents}
        limit={limits.statement}
        errors={errors}
      />
      <TextArea
        label="About me"
        name="bio"
        defaultValue={profile.bio}
        maxLength={limits.bio}
        hint="Line breaks are kept."
        error={errors.bio}
      />
      <TextField
        label="Contact email"
        name="contact_email"
        type="email"
        defaultValue={profile.contact_email}
        maxLength={limits.email}
        hint="Visitors see it when a message could not be sent."
        error={errors.contact_email}
      />
      <div className="grid gap-6 sm:grid-cols-[13rem_1fr]">
        <figure>
          {/* The same shape as the portrait's place at the top of the page. */}
          <div className="relative aspect-[900/952] rounded-2xl border border-line">
            <Image
              src={image?.url ?? portrait}
              alt="Your photo"
              fill
              sizes="13rem"
              className="object-contain object-bottom"
            />
            <div
              aria-hidden
              className="absolute top-[28%] left-[52%] aspect-[1/1.1] w-[41%] -translate-1/2 text-accent-text"
            >
              <TrackerFrame />
            </div>
          </div>
          <figcaption className="mt-2 text-muted">
            Your face belongs inside the frame.
          </figcaption>
        </figure>
        <ImageField
          key={portrait}
          label="Replace your photo"
          hint={
            image && !image.hasTransparency
              ? "This photo still has its background, which will show as a box. Cut yourself out first."
              : "A PNG or WebP of you with the background removed, about 900 × 952 pixels."
          }
          error={errors.image}
          image={image}
          onChange={setImage}
        />
      </div>
      <SaveBar state={state} pending={pending} />
    </form>
  );
}

/** A text, the words of it that are set in color, and how that looks. */
function TintedText({
  label,
  hint,
  name,
  text: savedText,
  accents: savedAccents,
  limit,
  errors,
}: {
  label: string;
  hint?: string;
  name: string;
  text: string;
  accents: string[];
  limit: number;
  errors: Record<string, string>;
}) {
  const [text, setText] = useState(savedText);
  const [accents, setAccents] = useState(savedAccents.join(", "));
  const phrases = accents
    .split(",")
    .map((phrase) => phrase.trim())
    .filter(Boolean);

  return (
    <div className="grid gap-4 rounded-3xl border border-line bg-surface p-5">
      <TextArea
        label={label}
        hint={hint}
        name={name}
        value={text}
        onChange={(event) => setText(event.currentTarget.value)}
        maxLength={limit}
        error={errors[name]}
      />
      <TextField
        label="Words in color"
        name={`${name}_accents`}
        value={accents}
        onChange={(event) => setAccents(event.currentTarget.value)}
        hint="From the text above, with commas between them."
        error={errors[`${name}_accents`]}
      />
      <p className="text-2xl leading-tight font-medium tracking-tight">
        <span className="sr-only">Preview: </span>
        {splitTinted(text, phrases).map(({ text, tint }, index) => (
          <span key={index} className={tint}>
            {text}
          </span>
        ))}
      </p>
    </div>
  );
}
