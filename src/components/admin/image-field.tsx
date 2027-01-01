"use client";

import { useEffect, useId, useState, type ReactNode } from "react";
import { FormError } from "./fields";
import { prepareImage, type PreparedImage } from "./prepare-image";

/**
 * Chooses an image and makes it ready. The form it belongs to shows the image
 * and sends it, with addImage().
 */
export function ImageField({
  label,
  hint,
  error,
  image,
  onChange,
}: {
  label: string;
  hint?: ReactNode;
  error?: string;
  image: PreparedImage | null;
  onChange: (image: PreparedImage | null) => void;
}) {
  const id = useId();
  const [problem, setProblem] = useState<string>();
  const [working, setWorking] = useState(false);

  // Frees the memory of an image that is no longer shown.
  const url = image?.url;
  useEffect(() => () => void (url && URL.revokeObjectURL(url)), [url]);

  async function choose(file: File | undefined) {
    setProblem(undefined);
    if (!file) return onChange(null);
    setWorking(true);
    try {
      onChange(await prepareImage(file));
    } catch {
      onChange(null);
      setProblem("This file cannot be used. Choose a JPEG, PNG or WebP image.");
    } finally {
      setWorking(false);
    }
  }

  const message = problem ?? error;
  return (
    <div>
      <label htmlFor={id} className="font-semibold">
        {label}
      </label>
      <input
        id={id}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        aria-invalid={message ? true : undefined}
        aria-describedby={`${id}-hint ${id}-error`}
        onChange={(event) => void choose(event.currentTarget.files?.[0])}
        className="field mt-2 cursor-pointer file:mr-4 file:cursor-pointer file:rounded-full file:border-0 file:bg-text/10 file:px-4 file:py-1.5 file:font-semibold file:text-text"
      />
      <div id={`${id}-hint`} className="mt-2 text-muted">
        {working ? "Reading the image…" : hint}
        <p>Anyone who has the address of an uploaded image can open it.</p>
      </div>
      <div id={`${id}-error`} className="mt-2 empty:hidden">
        {message && <FormError>{message}</FormError>}
      </div>
    </div>
  );
}

export function addImage(form: FormData, image: PreparedImage | null) {
  if (!image) return;
  form.set("image", image.file, "image");
  form.set("file_width", String(image.width));
  form.set("file_height", String(image.height));
}
