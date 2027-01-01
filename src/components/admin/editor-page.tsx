import Link from "next/link";

/** The frame of a page that edits one item of a list. */
export function EditorPage({
  title,
  back,
  children,
}: {
  title: string;
  back: { href: string; label: string };
  children: React.ReactNode;
}) {
  return (
    <>
      <Link
        href={back.href}
        className="font-semibold text-accent-text underline underline-offset-4"
      >
        {back.label}
      </Link>
      <h1 className="mt-4 text-4xl font-bold tracking-tight break-words">
        {title}
      </h1>
      <div className="mt-8">{children}</div>
    </>
  );
}
