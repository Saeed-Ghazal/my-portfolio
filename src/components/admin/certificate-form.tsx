"use client";

import Image from "next/image";
import { useState } from "react";
import { saveCertificate } from "@/app/admin/(protected)/content-actions";
import { fileUrl } from "@/lib/files";
import { limits } from "@/lib/validation";
import { Checkbox, SaveBar, TextField } from "./form-fields";
import { addImage, ImageField } from "./image-field";
import type { PreparedImage } from "./prepare-image";
import { useSave } from "./use-save";

export type CertificateValues = {
  id: string;
  title: string;
  issuer: string;
  description: string | null;
  issued_at: string | null;
  expiry_date: string | null;
  credential_url: string | null;
  file_path: string | null;
  is_published: boolean;
};

export function CertificateForm({
  certificate,
}: {
  certificate: CertificateValues | null;
}) {
  const [image, setImage] = useState<PreparedImage | null>(null);
  const { state, errors, pending, formProps } = useSave(
    saveCertificate,
    (form) => addImage(form, image),
  );
  const shown =
    image?.url ??
    (certificate?.file_path ? fileUrl(certificate.file_path) : null);

  return (
    <form {...formProps} className="grid max-w-2xl gap-6">
      <input type="hidden" name="id" value={certificate?.id ?? ""} />
      <TextField
        label="Title"
        name="title"
        defaultValue={certificate?.title}
        maxLength={limits.certificateTitle}
        error={errors.title}
      />
      <TextField
        label="Issued by"
        name="issuer"
        defaultValue={certificate?.issuer}
        maxLength={limits.certificateTitle}
        error={errors.issuer}
      />
      <TextField
        label="Note (optional)"
        name="description"
        defaultValue={certificate?.description ?? ""}
        maxLength={limits.description}
        hint="A short line under the issuer."
        error={errors.description}
      />
      {shown && (
        <div className="relative aspect-[1.38] max-w-sm overflow-hidden rounded-xl border border-line">
          <Image
            src={shown}
            alt="The certificate"
            fill
            sizes="24rem"
            className="object-cover"
          />
        </div>
      )}
      <ImageField
        key={certificate?.file_path}
        label={shown ? "Replace the image" : "Image of the certificate"}
        hint="The site shows images only. Save a PDF as an image first."
        error={errors.image}
        image={image}
        onChange={setImage}
      />
      <fieldset className="grid gap-6 rounded-3xl border border-line p-5">
        <legend className="px-2 font-semibold">
          For your records, not on the site
        </legend>
        <div className="grid gap-6 sm:grid-cols-2">
          <TextField
            label="Issued on"
            name="issued_at"
            type="date"
            defaultValue={certificate?.issued_at ?? ""}
            error={errors.issued_at}
          />
          <TextField
            label="Valid until"
            name="expiry_date"
            type="date"
            defaultValue={certificate?.expiry_date ?? ""}
            error={errors.expiry_date}
          />
        </div>
        <TextField
          label="Verification address"
          name="credential_url"
          type="url"
          defaultValue={certificate?.credential_url ?? ""}
          placeholder="https://…"
          error={errors.credential_url}
        />
      </fieldset>
      <Checkbox
        label="Show it on the site"
        name="is_published"
        defaultChecked={certificate?.is_published ?? false}
      />
      <SaveBar state={state} pending={pending} />
    </form>
  );
}
