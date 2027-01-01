"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const pages = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/messages", label: "Messages" },
  { href: "/admin/profile", label: "Profile" },
  { href: "/admin/projects", label: "Projects" },
  { href: "/admin/certificates", label: "Certificates" },
  { href: "/admin/skills", label: "Skills" },
  { href: "/admin/social", label: "Links" },
  { href: "/admin/mfa", label: "Devices and password" },
];

export function AdminNav() {
  const path = usePathname();

  return (
    <nav aria-label="Admin" className="flex flex-wrap gap-x-6 gap-y-1">
      {pages.map(({ href, label }) => {
        const here =
          path === href || (href !== "/admin" && path.startsWith(`${href}/`));
        return (
          <Link
            key={href}
            href={href}
            aria-current={here ? "page" : undefined}
            className="border-b-2 border-transparent py-2 font-semibold text-muted hover:text-text aria-[current=page]:border-accent-text aria-[current=page]:text-text"
          >
            {label}
          </Link>
        );
      })}
      {/* Loading the page ahead would remake it after every save, and a change that
          comes in meanwhile would be missed. */}
      <Link
        href="/"
        prefetch={false}
        className="py-2 font-semibold text-muted hover:text-text"
      >
        View site
      </Link>
    </nav>
  );
}
