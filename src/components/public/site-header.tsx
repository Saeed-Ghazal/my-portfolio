"use client";

import { Menu, Moon, Sun, X } from "lucide-react";
import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
} from "react";
import { ScrollProgress, ScrollProgressCatch } from "./scroll-progress";

const links = [
  { href: "#about", label: "About" },
  { href: "#projects", label: "Projects" },
  { href: "#skills", label: "Skills" },
  { href: "#certificates", label: "Certificates" },
];
const contact = { href: "#contact", label: "Contact" };

/**
 * Follows the page: whether it has left the top, and which section crosses the
 * line a little above the middle of the window.
 */
function usePagePosition() {
  const [scrolled, setScrolled] = useState(false);
  const [current, setCurrent] = useState("");

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries)
          if (entry.isIntersecting) setCurrent(`#${entry.target.id}`);
      },
      { rootMargin: "-40% 0px -60% 0px" },
    );
    for (const section of document.querySelectorAll("main > section[id]"))
      observer.observe(section);

    return () => {
      window.removeEventListener("scroll", onScroll);
      observer.disconnect();
    };
  }, []);

  return { scrolled, current };
}

function switchTheme() {
  const root = document.documentElement;
  const next = root.dataset.theme === "light" ? "dark" : "light";
  if (next === "light") root.dataset.theme = "light";
  else delete root.dataset.theme;
  try {
    localStorage.setItem("theme", next);
  } catch {
    // Storage can be blocked; the theme still changes for this visit.
  }
}

/** The new theme spreads over the page from the button, as a growing circle. */
async function toggleTheme(event: MouseEvent<HTMLButtonElement>) {
  if (
    !document.startViewTransition ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  )
    return switchTheme();

  const box = event.currentTarget.getBoundingClientRect();
  const x = box.left + box.width / 2;
  const y = box.top + box.height / 2;
  const radius = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y),
  );
  const root = document.documentElement;
  root.dataset.themeWipe = "";
  const transition = document.startViewTransition(switchTheme);
  try {
    await transition.ready;
    root.animate(
      {
        clipPath: [
          `circle(0px at ${x}px ${y}px)`,
          `circle(${radius}px at ${x}px ${y}px)`,
        ],
      },
      {
        duration: 650,
        easing: "cubic-bezier(0.65, 0, 0.35, 1)",
        pseudoElement: "::view-transition-new(root)",
      },
    );
    await transition.finished;
  } catch {
    // Skipped, for example by a second click. The theme has still changed.
  } finally {
    delete root.dataset.themeWipe;
  }
}

export function SiteHeader({ name }: { name: string }) {
  const [open, setOpen] = useState(false);
  const { scrolled, current } = usePagePosition();
  const menuButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      menuButton.current?.focus();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  const currentLabel = [...links, contact].find(
    (link) => link.href === current,
  )?.label;
  const iconButton =
    "grid size-11 place-items-center rounded-full glass";

  return (
    <header
      data-solid={scrolled || open || undefined}
      className="site-header fixed inset-x-0 top-0 z-40"
    >
      <ScrollProgress />
      <div className="site-header-bar shell relative flex items-center justify-between">
        <a
          href="#top"
          className="py-1.5 leading-tight font-bold tracking-tight"
        >
          <span className="block font-display text-xl xl:text-2xl">{name}</span>
          {/* Small screens have no visible links to mark, so the section is
            named here. */}
          {currentLabel && (
            <span
              aria-hidden
              className="block text-base font-semibold tracking-normal text-accent-text lg:hidden"
            >
              {currentLabel}
            </span>
          )}
        </a>

        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex gap-2">
            {links.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  aria-current={link.href === current ? "location" : undefined}
                  className={`nav-link nav-${link.href.slice(1)} block rounded-full glass px-4 py-2.5 font-medium xl:px-5`}
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Switch between light and dark theme"
            className={iconButton}
          >
            <Sun aria-hidden className="size-5 [[data-theme=light]_&]:hidden" />
            <Moon
              aria-hidden
              className="hidden size-5 [[data-theme=light]_&]:block"
            />
          </button>
          <a
            href={contact.href}
            aria-current={contact.href === current ? "location" : undefined}
            className="hidden rounded-full glass px-5 py-2.5 font-semibold aria-[current]:glass-violet sm:block"
          >
            Contact me
          </a>
          <button
            ref={menuButton}
            type="button"
            onClick={() => setOpen(!open)}
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? "Close menu" : "Open menu"}
            className={`${iconButton} lg:hidden`}
          >
            {open ? (
              <X aria-hidden className="size-5" />
            ) : (
              <Menu aria-hidden className="size-5" />
            )}
          </button>
        </div>

        <nav
          id="mobile-menu"
          aria-label="Mobile"
          hidden={!open}
          className="mobile-menu absolute inset-x-0 top-[calc(100%+0.5rem)] rounded-3xl p-3 shadow-2xl shadow-ink/50 lg:hidden"
        >
          <ul>
            {[...links, contact].map((link, index) => (
              <li
                key={link.href}
                style={{ "--i": index } as CSSProperties}
                className="mobile-menu-item"
              >
                <a
                  href={link.href}
                  onClick={() => setOpen(false)}
                  aria-current={link.href === current ? "location" : undefined}
                  className={`mobile-link nav-${link.href.slice(1)} block rounded-2xl px-4 py-3 text-2xl font-bold tracking-tight`}
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <ScrollProgressCatch />
    </header>
  );
}
