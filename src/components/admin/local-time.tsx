"use client";

import { useSyncExternalStore } from "react";

const format = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeStyle: "short",
});
const never = () => () => {};

/** A time in the reader's own time zone, which only the browser knows. */
export function LocalTime({ value }: { value: string }) {
  const text = useSyncExternalStore(
    never,
    () => format.format(new Date(value)),
    () => "",
  );
  return <time dateTime={value}>{text}</time>;
}
