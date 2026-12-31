"use client";

import { Maximize2, X } from "lucide-react";
import Image from "next/image";
import { useRef, useState, type CSSProperties, type MouseEvent } from "react";
import { flushSync } from "react-dom";
import type { Certificate } from "@/lib/content";

/** The browser moves one element's picture to the other that has this name. */
const SHARED = "certificate";
/** Longest wait for the large image before opening without it. */
const IMAGE_WAIT_MS = 400;

function canMorph() {
  return (
    "startViewTransition" in document &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/** Certificate thumbnails that grow to full size in a dialog. */
export function CertificateGallery({
  certificates,
}: {
  certificates: Certificate[];
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [selected, setSelected] = useState<Certificate | null>(null);

  const large = useRef<HTMLImageElement>(null);
  const thumbnail = useRef<HTMLElement>(null);

  // Loads the large image before the click that needs it.
  function prepare(certificate: Certificate) {
    if (!dialog.current?.open) setSelected(certificate);
  }

  /** Runs `change` while the picture travels between the two elements. */
  async function morph(
    from: HTMLElement | null,
    to: HTMLElement | null,
    change: () => void,
  ) {
    if (!from || !to || !canMorph()) return change();
    from.style.viewTransitionName = SHARED;
    const transition = document.startViewTransition(() => {
      from.style.viewTransitionName = "";
      to.style.viewTransitionName = SHARED;
      change();
    });
    try {
      await transition.finished;
    } finally {
      to.style.viewTransitionName = "";
    }
  }

  async function open(
    certificate: Certificate,
    event: MouseEvent<HTMLButtonElement>,
  ) {
    thumbnail.current =
      event.currentTarget
        .closest("li")
        ?.querySelector<HTMLElement>("[data-thumbnail]") ?? null;
    // Render first, so the dialog moves focus to a control inside it.
    flushSync(() => setSelected(certificate));
    if (canMorph())
      await Promise.race([
        large.current?.decode().catch(() => {}),
        new Promise((resolve) => setTimeout(resolve, IMAGE_WAIT_MS)),
      ]);
    if (dialog.current?.open) return;
    await morph(thumbnail.current, large.current, () =>
      dialog.current?.showModal(),
    );
  }

  function close() {
    if (!dialog.current?.open) return;
    void morph(large.current, thumbnail.current, () => dialog.current?.close());
  }

  return (
    <>
      <ul className="certificate-deck mt-10 grid auto-rows-fr gap-4 lg:mt-14 lg:grid-cols-2 xl:grid-cols-5">
        {certificates.map((certificate, index) => (
          <li
            key={certificate.id}
            style={{ "--i": index } as CSSProperties}
            onPointerEnter={() => prepare(certificate)}
            className="certificate relative flex items-center gap-4 rounded-3xl border border-line bg-surface p-3 sm:gap-6 xl:flex-col xl:items-stretch xl:gap-0"
          >
            <div className="relative aspect-[1.38] w-2/5 max-w-64 shrink-0 overflow-hidden rounded-xl xl:w-full xl:max-w-none">
              <Image
                data-thumbnail
                src={certificate.image}
                alt=""
                fill
                sizes="(min-width: 1280px) 19vw, (min-width: 640px) 16rem, 40vw"
                className="rounded-xl object-cover"
              />
              <span className="certificate-zoom absolute right-1.5 bottom-1.5 z-10 grid size-7 sm:size-9 place-items-center rounded-full glass glass-dark">
                <Maximize2 aria-hidden className="size-3.5 sm:size-4" />
              </span>
            </div>
            <div className="min-w-0 xl:px-2 xl:pt-5 xl:pb-3">
              <h3 className="text-lg leading-snug font-semibold text-balance sm:text-xl">
                {/* Stretched, so the whole card enlarges the certificate. */}
                <button
                  type="button"
                  onClick={(event) => open(certificate, event)}
                  onFocus={() => prepare(certificate)}
                  aria-haspopup="dialog"
                  className="cursor-zoom-in text-left after:absolute after:inset-0 after:z-20 after:rounded-3xl focus-visible:outline-none focus-visible:after:outline-3 focus-visible:after:outline-offset-3 focus-visible:after:outline-accent-text"
                >
                  {certificate.title}
                  <span className="sr-only"> (enlarge certificate)</span>
                </button>
              </h3>
              <p className="mt-2 text-base leading-relaxed text-muted">
                {certificate.issuer}
                {certificate.detail && (
                  <>
                    <br />
                    {certificate.detail}
                  </>
                )}
              </p>
            </div>
          </li>
        ))}
      </ul>

      <dialog
        ref={dialog}
        aria-label={selected?.title}
        onClick={(event) => {
          // Only the backdrop reports the dialog itself as the target.
          if (event.target === event.currentTarget) close();
        }}
        // The Escape key.
        onCancel={(event) => {
          event.preventDefault();
          close();
        }}
        className="certificate-dialog"
      >
        {selected && (
          <div className="p-3 sm:p-5">
            <div className="mb-3 flex items-center justify-between gap-4 sm:mb-4">
              <p className="text-lg font-semibold sm:text-xl">
                {selected.title}
              </p>
              <button
                type="button"
                onClick={close}
                aria-label="Close certificate"
                className="grid size-11 shrink-0 place-items-center rounded-full glass"
              >
                <X aria-hidden className="size-5" />
              </button>
            </div>
            <Image
              key={selected.id}
              ref={large}
              loading="eager"
              src={selected.image}
              alt={`Certificate for ${selected.title} from ${selected.issuer}`}
              width={1600}
              height={selected.imageHeight}
              sizes="90vw"
              // As wide as the window allows without the height overflowing.
              style={{
                width: `min(94vw, ${(82 * 1600) / selected.imageHeight}svh)`,
              }}
              className="h-auto max-w-full rounded-xl"
            />
          </div>
        )}
      </dialog>
    </>
  );
}
