"use client";

import { useEffect, useState } from "react";
import { SPARKLE } from "@/lib/sky";

/*
 * A small constellation on the left (wide screens), a star per section. The
 * section in the middle of the screen is the bright star, the lines light up
 * as far as it, and each star jumps to its section.
 */

const RAIL = [
  { id: "home", title: "Intro" },
  { id: "about", title: "About" },
  { id: "work", title: "Work" },
  { id: "experience", title: "Experience" },
  { id: "contact", title: "Contact" },
] as const;

/** Where each star sits, in px: uneven, like a real constellation. */
const STARS: [number, number][] = [
  [9, 6],
  [21, 50],
  [6, 98],
  [19, 140],
  [10, 186],
];
const WIDTH = 28;
const HEIGHT = 192;

export function TraceRail() {
  const [active, setActive] = useState<string>("home");

  useEffect(() => {
    // A section is "current" while it crosses a thin band across the middle
    // of the screen.
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) if (entry.isIntersecting) setActive(entry.target.id);
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    for (const { id } of RAIL) {
      const section = document.getElementById(id);
      if (section) observer.observe(section);
    }
    return () => observer.disconnect();
  }, []);

  const activeIndex = RAIL.findIndex((item) => item.id === active);

  return (
    <nav
      aria-label="Page sections"
      className="hidden xl:block fixed left-3 top-1/2 -translate-y-1/2 z-40"
    >
      <div className="relative" style={{ width: WIDTH, height: HEIGHT }}>
        <svg
          aria-hidden="true"
          className="absolute inset-0 overflow-visible"
          width={WIDTH}
          height={HEIGHT}
        >
          {STARS.slice(1).map(([x, y], i) => (
            <line
              key={i}
              x1={STARS[i][0]}
              y1={STARS[i][1]}
              x2={x}
              y2={y}
              strokeWidth={1}
              className="transition-[stroke] duration-500"
              style={{ stroke: i < activeIndex ? "rgba(169, 205, 255, 0.55)" : "rgba(255, 255, 255, 0.1)" }}
            />
          ))}
        </svg>

        {RAIL.map((item, i) => {
          const [x, y] = STARS[i];
          const isActive = i === activeIndex;
          const reached = i <= activeIndex;
          return (
            <a
              key={item.id}
              href={`#${item.id}`}
              aria-label={item.title}
              aria-current={isActive ? "location" : undefined}
              className="group absolute w-6 h-6 -ml-3 -mt-3 flex items-center outline-none"
              style={{ left: x, top: y }}
            >
              <span className="relative grid place-items-center w-6 h-6">
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute -inset-2 rounded-full"
                    style={{ background: "radial-gradient(closest-side, rgba(169, 205, 255, 0.35), transparent)" }}
                  />
                )}
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  className={`relative transition-[width,height,color] duration-300 group-hover:text-white group-focus-visible:text-white ${
                    isActive ? "w-5 h-5 text-white" : reached ? "w-3 h-3 text-accent-light" : "w-2.5 h-2.5 text-white/35"
                  }`}
                >
                  <path d={SPARKLE} fill="currentColor" />
                </svg>
              </span>
              {/* Labels show on hover or focus; the current one stays visible
                  on very wide screens, where it cannot cover the content. */}
              <span
                aria-hidden="true"
                className={`absolute left-7 text-[11px] whitespace-nowrap px-2 py-0.5 rounded-md bg-charcoal-bg/90 border border-white/5 text-charcoal-muted transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100 ${
                  isActive ? "opacity-0 2xl:opacity-100 text-white" : "opacity-0"
                }`}
              >
                {item.title}
              </span>
            </a>
          );
        })}
      </div>
    </nav>
  );
}
