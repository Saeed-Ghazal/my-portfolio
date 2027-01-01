import { ArrowDown } from "lucide-react";
import portraitLarge from "@/images/portrait-900.webp";
import portraitSmall from "@/images/portrait-640.webp";
import { splitName, type Profile } from "@/lib/content";
import { FaceTracker } from "./face-tracker";
import { HiddenLetter } from "./hidden-letter";
import { HeroStage, MotionToggle } from "./hero-motion";
import { PortraitLight } from "./portrait-light";
import { PuzzleInvite } from "./puzzle-invite";
import { Robot } from "./robot";
import { splitTinted } from "./tinted";

export function Hero({ profile }: { profile: Profile }) {
  const name = splitName(profile.fullName);

  return (
    <HeroStage>
      <div className="hero-portrait">
        <div className="hero-portrait-layer">
          {/* Both sizes ship with the site. next/image would make them on a
              visitor's request, and the first visitor would wait for it. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={portraitLarge.src}
            srcSet={`${portraitSmall.src} 640w, ${portraitLarge.src} 900w`}
            sizes="(min-width: 1024px) min(78vh, 51rem), min(68vh, 128vw)"
            width={portraitLarge.width}
            height={portraitLarge.height}
            alt={`Portrait of ${profile.fullName}`}
            fetchPriority="high"
            className="absolute inset-0 size-full object-contain object-bottom"
          />
          <PortraitLight />
          <FaceTracker />
        </div>
      </div>

      <HiddenLetter where="hero" className="hero-letter" />

      <div className="shell relative z-10 flex flex-1 flex-col justify-between pt-24 pb-4 sm:pb-8 lg:pt-32 lg:pb-12">
        <p className="max-w-[22rem] text-2xl leading-tight font-medium tracking-tight text-balance lg:max-w-[17rem] lg:text-[1.75rem] xl:max-w-[28rem] xl:text-[2.6rem]">
          {splitTinted(profile.shortIntro, profile.shortIntroAccents).map(
            ({ text, tint }, index) => (
              <span key={index} className={tint}>
                {text}
              </span>
            ),
          )}
        </p>

        <div className="lg:ml-auto">
          <div className="relative w-fit">
            <Robot className="hero-robot" sway leaves="down" />
            <h1 className="hero-name">
              <span className="hero-line block">{name.first}</span>{" "}
              <span
                className="hero-line hero-last-name block"
                style={{ animationDelay: "120ms" }}
              >
                {name.last}
              </span>
            </h1>
          </div>
          <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-1">
            <div className="hero-actions flex items-center gap-2 whitespace-nowrap max-sm:w-full sm:gap-3">
              <a
                href="#projects"
                className="flex items-center justify-center gap-2 rounded-full glass glass-violet px-1 py-3.5 max-sm:flex-auto font-semibold sm:px-6 xl:px-7 xl:py-4 xl:text-lg"
              >
                See my projects
                <ArrowDown aria-hidden className="hidden size-5 sm:block" />
              </a>
              <a
                href="#contact"
                className="rounded-full glass px-1 py-3.5 text-center max-sm:flex-auto font-semibold sm:px-6 xl:px-7 xl:py-4 xl:text-lg"
              >
                Contact me
              </a>
              <MotionToggle />
            </div>
            <PuzzleInvite />
          </div>
        </div>
      </div>
    </HeroStage>
  );
}
