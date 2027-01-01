"use client";

import { useState } from "react";
import { saveSkill } from "@/app/admin/(protected)/content-actions";
import { SkillLogo } from "@/components/public/skill-logo";
import type { SkillIcon } from "@/lib/content";
import { fileUrl } from "@/lib/files";
import { limits } from "@/lib/validation";
import { Checkbox, SaveBar, SelectField, TextField } from "./form-fields";
import { addImage, ImageField } from "./image-field";
import type { PreparedImage } from "./prepare-image";
import { useSave } from "./use-save";

export type SkillValues = {
  id: string;
  name: string;
  group_label: string;
  is_core: boolean;
  logo_path: string | null;
  icon: SkillIcon | null;
  is_published: boolean;
};

const pictures: { value: SkillIcon | "logo"; label: string }[] = [
  { value: "logo", label: "A logo" },
  { value: "brain", label: "Icon: brain" },
  { value: "network", label: "Icon: network" },
  { value: "vision", label: "Icon: face scan" },
  { value: "language", label: "Icon: conversation" },
  { value: "chart", label: "Icon: chart" },
  { value: "robot", label: "Icon: robot" },
  { value: "simulation", label: "Icon: orbit" },
];

export function SkillForm({
  skill,
  groups,
}: {
  skill: SkillValues | null;
  groups: string[];
}) {
  const [picture, setPicture] = useState<SkillIcon | "logo">(
    skill?.icon ?? "logo",
  );
  const [image, setImage] = useState<PreparedImage | null>(null);
  const { state, errors, pending, formProps } = useSave(saveSkill, (form) =>
    addImage(form, image),
  );
  const logo =
    image?.url ?? (skill?.logo_path ? fileUrl(skill.logo_path) : null);

  return (
    <form {...formProps} className="grid max-w-2xl gap-6">
      <input type="hidden" name="id" value={skill?.id ?? ""} />
      <TextField
        label="Name"
        name="name"
        defaultValue={skill?.name}
        maxLength={limits.skill}
        error={errors.name}
      />
      <TextField
        label="Group"
        name="group_label"
        list="skill-groups"
        defaultValue={skill?.group_label}
        maxLength={limits.skill}
        hint="Choose one you have, or type a new one."
        error={errors.group_label}
      />
      <datalist id="skill-groups">
        {groups.map((group) => (
          <option key={group} value={group} />
        ))}
      </datalist>
      <Checkbox
        label="Core skill"
        hint="Shown first and larger."
        name="is_core"
        defaultChecked={skill?.is_core ?? false}
      />
      <SelectField
        label="Picture"
        name="picture"
        value={picture}
        onChange={(event) =>
          setPicture(event.currentTarget.value as typeof picture)
        }
        options={pictures}
        error={errors.picture}
      />
      {picture !== "logo" ? (
        <SkillLogo skill={{ name: "", icon: picture }} />
      ) : (
        <>
          {logo && <SkillLogo skill={{ name: "", logo }} />}
          <ImageField
            key={skill?.logo_path}
            label={logo ? "Replace the logo" : "Logo"}
            hint="Square, with the background removed."
            error={errors.image}
            image={image}
            onChange={setImage}
          />
        </>
      )}
      <Checkbox
        label="Show it on the site"
        name="is_published"
        defaultChecked={skill?.is_published ?? false}
      />
      <SaveBar state={state} pending={pending} />
    </form>
  );
}
