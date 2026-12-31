import {
  Bot,
  BrainCircuit,
  ChartColumn,
  MessagesSquare,
  Network,
  Orbit,
  ScanFace,
  type LucideIcon,
} from "lucide-react";
import Image from "next/image";
import type { Skill, SkillIcon } from "@/lib/content";

// Skills without an official logo share one drawn style.
const icons: Record<SkillIcon, LucideIcon> = {
  brain: BrainCircuit,
  network: Network,
  vision: ScanFace,
  language: MessagesSquare,
  chart: ChartColumn,
  robot: Bot,
  simulation: Orbit,
};

/** Decorative: the skill's name is always written next to it. */
export function SkillLogo({ skill }: { skill: Skill }) {
  const size = skill.core ? "size-16 lg:size-20" : "size-9";

  if ("icon" in skill) {
    const Icon = icons[skill.icon];
    return (
      <Icon
        aria-hidden
        strokeWidth={skill.core ? 1.4 : 1.6}
        className={`-ml-[0.08em] shrink-0 text-accent-text ${size}`}
      />
    );
  }
  return (
    <Image
      src={skill.logo}
      alt=""
      width={160}
      height={160}
      className={`shrink-0 object-contain object-left ${size}`}
    />
  );
}
