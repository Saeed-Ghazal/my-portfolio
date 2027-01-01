"use client";

import { useState } from "react";
import { saveSocialLink } from "@/app/admin/(protected)/content-actions";
import { SocialIcon } from "@/components/public/social-icon";
import { platforms, type SocialPlatform } from "@/lib/platforms";
import { limits } from "@/lib/validation";
import { Checkbox, SaveBar, SelectField, TextField } from "./form-fields";
import { useSave } from "./use-save";

export type SocialLinkValues = {
  id: string;
  platform: SocialPlatform;
  label: string;
  url: string;
  is_active: boolean;
};

/** What the page calls a site. The name of another site is for the admin. */
function usualLabel(platform: SocialPlatform) {
  if (platform === "other") return "";
  return platform === "x" ? "X" : platforms[platform];
}

export function SocialLinkForm({
  link,
  free,
}: {
  link: SocialLinkValues | null;
  /** The sites this link may be for: each has one, but for other sites. */
  free: SocialPlatform[];
}) {
  const [platform, setPlatform] = useState(link?.platform ?? free[0]);
  const [label, setLabel] = useState(link?.label ?? usualLabel(free[0]));
  const { state, errors, pending, formProps } = useSave(saveSocialLink);

  function choose(next: SocialPlatform) {
    setPlatform(next);
    // A label of the admin's own stays.
    if (!label || label === usualLabel(platform)) setLabel(usualLabel(next));
  }

  return (
    <form {...formProps} className="grid max-w-2xl gap-6">
      <input type="hidden" name="id" value={link?.id ?? ""} />
      <SelectField
        label="Site"
        name="platform"
        value={platform}
        onChange={(event) =>
          choose(event.currentTarget.value as SocialPlatform)
        }
        options={free.map((platform) => ({
          value: platform,
          label: platforms[platform],
        }))}
        hint="Choose “Another site” for one that is not in the list."
        error={errors.platform}
      />
      <TextField
        label="Label"
        name="label"
        value={label}
        onChange={(event) => setLabel(event.currentTarget.value)}
        maxLength={limits.linkLabel}
        hint="The text beside the icon."
        error={errors.label}
      />
      <p className="flex items-center gap-3 text-lg font-semibold">
        <span className="sr-only">Preview: </span>
        <SocialIcon platform={platform} />
        {label}
      </p>
      <TextField
        label="Address"
        name="url"
        type="url"
        defaultValue={link?.url}
        placeholder={
          platform === "whatsapp" ? "https://wa.me/962…" : "https://…"
        }
        hint={
          platform === "whatsapp"
            ? "https://wa.me/ and your number with the country code, without + or zeros before it. Every visitor can see the number."
            : undefined
        }
        error={errors.url}
      />
      <Checkbox
        label="Show it on the site"
        name="is_active"
        defaultChecked={link?.is_active ?? true}
      />
      <SaveBar state={state} pending={pending} />
    </form>
  );
}
