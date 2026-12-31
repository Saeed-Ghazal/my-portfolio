/** Splits a text around the phrases that get one of the three text tints. */
export function splitTinted(text: string, phrases: string[]) {
  const pattern = phrases
    .map((phrase) => phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
    .join("|");
  if (!pattern) return [{ text, tint: "" }];
  return text.split(new RegExp(`\\b(${pattern})\\b`)).map((part) => {
    const index = phrases.indexOf(part);
    return { text: part, tint: index < 0 ? "" : `tint-${(index % 3) + 1}` };
  });
}
