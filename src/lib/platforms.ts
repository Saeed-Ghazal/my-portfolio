/** The sites the page has an icon for, and "other" with a globe. */
export const platforms = {
  github: "GitHub",
  linkedin: "LinkedIn",
  youtube: "YouTube",
  instagram: "Instagram",
  whatsapp: "WhatsApp",
  x: "X (Twitter)",
  facebook: "Facebook",
  telegram: "Telegram",
  tiktok: "TikTok",
  snapchat: "Snapchat",
  discord: "Discord",
  threads: "Threads",
  medium: "Medium",
  gitlab: "GitLab",
  other: "Another site",
} as const;

export type SocialPlatform = keyof typeof platforms;
