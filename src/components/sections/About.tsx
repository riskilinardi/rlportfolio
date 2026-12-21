import type { CSSProperties } from "react";
import Image from "next/image";
import { Award, CakeSlice } from "lucide-react";
import { siteConfig } from "@/data/site";
import { awards } from "@/data/experience";
import { SPARKLE } from "@/lib/sky";
import { Reveal } from "@/components/ui/Reveal";
import { Eyebrow } from "@/components/ui/Eyebrow";

export function About() {
  return (
    <section id="about" className="relative px-6 md:px-10 py-20 md:py-24">
      <div className="max-w-7xl mx-auto">
        {/* On a phone: heading, polaroid, then the story. From md up the
            polaroid sits on the left and the text centres beside it. */}
        <div className="grid gap-y-10 md:gap-y-0 md:gap-x-14 lg:gap-x-24 md:grid-cols-[16rem_minmax(0,1fr)] lg:grid-cols-[21rem_minmax(0,1fr)] md:grid-rows-[1fr_auto_auto_1fr]">
          <Reveal className="md:col-start-2 md:row-start-2">
            <Eyebrow file="about.md" />
            <h2 className="text-4xl md:text-6xl text-white font-light font-display leading-[1.05] md:mb-8">
              Useful is my favourite feature.
            </h2>
          </Reveal>

          <Reveal animation="fadeLeft" className="md:col-start-1 md:row-start-1 md:row-span-4 md:self-center">
            <Polaroid />
          </Reveal>

          <Reveal className="md:col-start-2 md:row-start-3">
            <div className="space-y-4 max-w-2xl">
              {siteConfig.bio.map((paragraph) => (
                <p key={paragraph} className="text-charcoal-muted text-base md:text-lg leading-relaxed">
                  {paragraph}
                </p>
              ))}
            </div>
            <div className="mt-8 flex items-start gap-4 max-w-2xl">
              <span className="shrink-0 grid place-items-center w-9 h-9 rounded-full border border-amber-300/20 bg-amber-300/10 text-amber-200">
                <CakeSlice size={16} />
              </span>
              <p className="pt-1 font-display italic font-light text-lg md:text-xl leading-normal text-charcoal-text/85">
                {siteConfig.offKeyboard}
              </p>
            </div>
          </Reveal>
        </div>

        <Recognition />
      </div>
    </section>
  );
}

/** The photo as a polaroid, tilted a little until you point at it. */
function Polaroid() {
  return (
    <figure className="mx-auto w-64 md:w-full max-w-[21rem] -rotate-2 lg:-rotate-3 motion-safe:transition-transform motion-safe:duration-500 hover:rotate-0 hover:-translate-y-1 rounded-md bg-[#f2efe7] p-3 pb-0 md:p-3.5 md:pb-0 shadow-[0_40px_80px_-20px_rgba(0,0,0,0.65)]">
      <div className="relative aspect-[6/7] overflow-hidden rounded-[2px] bg-charcoal-surface">
        <Image
          src={siteConfig.photo}
          alt={`Photo of ${siteConfig.name}`}
          fill
          sizes="(max-width: 768px) 16rem, 21rem"
          className="object-cover object-[50%_30%]"
        />
      </div>
      <figcaption className="flex items-center justify-center gap-2 h-14 md:h-16 font-display italic text-lg md:text-xl text-[#1d2333]">
        {siteConfig.photoCaption}
        <svg aria-hidden="true" viewBox="0 0 24 24" className="w-3.5 h-3.5 text-accent-deep">
          <path d={SPARKLE} fill="currentColor" />
        </svg>
      </figcaption>
    </figure>
  );
}

/*
 * The awards as a constellation, brightest star for the biggest award. On
 * wide screens the stars run across in a band, joined by a line; below that
 * the line runs down the left, like the section rail.
 */

/** The band the stars sit in on wide screens, in px (matches lg:h-[110px]). */
const BAND = 110;
/** How far down the band each star sits, in px. */
const STAR_Y = [44, 22, 78, 56, 90];
/** Star size (px) and glow strength by magnitude. */
const STAR_SIZE = [34, 26, 20, 17];
const STAR_GLOW = [1, 0.85, 0.6, 0.45];

function Recognition() {
  const count = awards.length;
  const starY = (i: number) => STAR_Y[i % STAR_Y.length];
  // x in percent of the width, y in px: the svg stretches sideways only.
  const line = awards.map((_, i) => `${((i + 0.5) * 100) / count},${starY(i)}`).join(" ");

  return (
    <Reveal className="mt-20 md:mt-28">
      <h3 className="flex items-center gap-2 mb-8 lg:mb-2 text-sm text-charcoal-muted">
        <Award size={15} className="text-accent" />
        Recognition
      </h3>

      <div className="relative">
        <svg
          aria-hidden="true"
          viewBox={`0 0 100 ${BAND}`}
          preserveAspectRatio="none"
          className="hidden lg:block absolute inset-x-0 top-0 w-full"
          style={{ height: BAND }}
        >
          <polyline
            points={line}
            fill="none"
            stroke="rgba(169, 205, 255, 0.4)"
            strokeWidth={1}
            vectorEffect="non-scaling-stroke"
          />
        </svg>

        <ol
          className="relative lg:grid"
          style={{ gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }}
        >
          {awards.map((award, i) => {
            const magnitude = award.magnitude ?? 2;
            const size = STAR_SIZE[magnitude];
            const [name, prize] = award.title.split(" · ");
            // The issuer only when the award's name doesn't already say it.
            const note = [name.includes(award.issuer) ? null : award.issuer, award.detail]
              .filter(Boolean)
              .join(" · ");

            return (
              <li
                key={award.title}
                className="group relative grid grid-cols-[2rem_minmax(0,1fr)] gap-x-4 pb-8 last:pb-0 lg:flex lg:flex-col lg:items-center lg:text-center lg:px-3 lg:pb-0"
              >
                {i < count - 1 && (
                  <span aria-hidden="true" className="lg:hidden absolute left-4 top-3.5 -bottom-3.5 w-px bg-accent-light/30" />
                )}

                <span
                  aria-hidden="true"
                  className="relative h-7 lg:h-[110px] lg:w-full"
                  style={{ "--star-y": `${starY(i)}px` } as CSSProperties}
                >
                  <span
                    className="absolute left-1/2 top-1/2 lg:top-[var(--star-y)] -translate-x-1/2 -translate-y-1/2 motion-safe:transition-transform motion-safe:duration-300 group-hover:scale-125"
                    style={{ width: size, height: size }}
                  >
                    <span
                      className="absolute -inset-[70%] rounded-full"
                      style={{
                        background: "radial-gradient(closest-side, rgba(169, 205, 255, 0.4), transparent)",
                        opacity: STAR_GLOW[magnitude],
                      }}
                    />
                    <svg viewBox="0 0 24 24" className={`relative w-full h-full ${magnitude <= 1 ? "text-white" : "text-accent-light"}`}>
                      <path d={SPARKLE} fill="currentColor" />
                    </svg>
                  </span>
                </span>

                <div className="lg:mt-1">
                  <p className="font-mono text-xs text-accent-light">{award.year}</p>
                  <p className="mt-1.5 font-display italic text-xl md:text-2xl leading-tight text-accent-light text-balance">
                    {prize ?? name}
                  </p>
                  {prize && <p className="mt-1 text-[15px] text-charcoal-text">{name}</p>}
                  {note && (
                    <p className="mt-1 text-sm leading-relaxed text-charcoal-muted text-balance lg:max-w-[14rem] lg:mx-auto">
                      {note}
                    </p>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </Reveal>
  );
}
