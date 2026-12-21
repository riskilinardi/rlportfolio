"use client";

import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import { projects, shippedProjects } from "@/data/projects";
import { usesTech } from "@/data/stack";
import { Reveal } from "@/components/ui/Reveal";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { scrollToId } from "@/lib/actions";
import type { Project } from "@/types";
import { CompactRow } from "./work/CompactRow";
import { ProjectCard, ProjectVisual } from "./work/ProjectCard";
import { StackFilter } from "./work/StackFilter";

const NUMBER_WORDS = ["Zero", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];
const inWords = (n: number) => NUMBER_WORDS[n] ?? String(n);
const numberOf = (project: Project) => projects.indexOf(project) + 1;

// "Six things I've shipped, and one on the way."
const inProgress = projects.length - shippedProjects.length;
const HEADING =
  `${inWords(shippedProjects.length)} things I've shipped` +
  (inProgress > 0 ? `, and ${inWords(inProgress).toLowerCase()} on the way.` : ".");

/**
 * On wide screens, the screenshot of the project you're reading stays pinned
 * beside the text and crossfades to the next one as it scrolls by.
 */
function PinnedVisuals({ projects: list, active }: { projects: Project[]; active: number }) {
  return (
    <div data-sky-ignore className="sticky top-0 h-screen flex flex-col justify-center gap-5 py-24">
      <div className="relative grid items-center">
        <div
          aria-hidden="true"
          className="absolute -inset-16 -z-10"
          style={{ background: "radial-gradient(closest-side, rgba(124, 178, 255, 0.14), transparent)" }}
        />
        {list.map((project, i) => (
          <div
            key={project.id}
            aria-hidden={i !== active}
            className={`[grid-area:1/1] transition-[opacity,transform] duration-700 ease-out ${
              i === active ? "opacity-100" : "opacity-0 scale-[0.97] pointer-events-none"
            }`}
          >
            <ProjectVisual project={project} />
          </div>
        ))}
      </div>
      <div aria-hidden="true" className="flex items-center gap-2">
        {list.map((project, i) => (
          <span
            key={project.id}
            className={`h-1 rounded-full transition-all duration-500 ${
              i === active ? "w-8 bg-accent-light" : "w-1 bg-white/20"
            }`}
          />
        ))}
      </div>
    </div>
  );
}

export function Work() {
  const [selectedTech, setSelectedTech] = useState<string | null>(null);
  const [active, setActive] = useState(0);

  const visible = selectedTech ? projects.filter((p) => usesTech(p, selectedTech)) : projects;
  const large = visible.filter((p) => p.size === "large");
  const compact = visible.filter((p) => p.size === "compact");
  const largeKey = large.map((p) => p.id).join();

  // The project crossing the middle of the screen is the one whose screenshot shows.
  useEffect(() => {
    const steps = document.querySelectorAll<HTMLElement>("#work [data-project-step]");
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(Number((entry.target as HTMLElement).dataset.projectStep));
        }
      },
      { rootMargin: "-50% 0px -50% 0px" },
    );
    steps.forEach((step) => observer.observe(step));
    return () => observer.disconnect();
  }, [largeKey]);

  const toggleTech = (tech: string) =>
    setSelectedTech((current) => (current === tech ? null : tech));

  return (
    <section id="work" className="relative px-6 md:px-10 py-20 md:py-24">
      <div className="max-w-7xl mx-auto">
        <Reveal>
          <div className="flex flex-wrap items-end justify-between gap-6 mb-10">
            <div>
              <Eyebrow file="projects.md" />
              <h2 className="text-4xl md:text-6xl text-white font-light font-display leading-tight">
                {HEADING}
              </h2>
            </div>
            <p className="text-charcoal-muted text-sm md:text-base max-w-sm leading-relaxed">
              Only got a minute? Start with{" "}
              <a
                href="#project-trackery"
                className="text-white underline decoration-accent/50 underline-offset-4 hover:decoration-accent transition-colors"
              >
                Trackery
              </a>
              . Everything else has a live demo or source code you can poke at.
            </p>
          </div>
        </Reveal>

        <StackFilter
          selected={selectedTech}
          matches={visible.length}
          onSelect={toggleTech}
          onClear={() => setSelectedTech(null)}
        />

        <div className="space-y-8">
          <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-14 xl:gap-20">
            <div className="space-y-8 lg:space-y-0">
              {large.map((project, i) => (
                <ProjectCard
                  key={project.id}
                  project={project}
                  number={numberOf(project)}
                  step={i}
                  selectedTech={selectedTech}
                  onSelectTech={(tech) => {
                    toggleTech(tech);
                    scrollToId("stack");
                  }}
                />
              ))}
            </div>
            {large.length > 0 && (
              <div className="hidden lg:block">
                <PinnedVisuals projects={large} active={Math.min(active, large.length - 1)} />
              </div>
            )}
          </div>

          {compact.length > 0 && (
            <div className={large.length > 0 ? "pt-6" : ""}>
              <div className="flex items-center justify-between gap-4 mb-4 text-sm text-charcoal-muted-deep">
                <span>{large.length > 0 ? "More projects" : ""}</span>
                {compact.length > 1 && (
                  <span aria-hidden="true" className="lg:hidden inline-flex items-center gap-1.5">
                    Swipe
                    <ArrowRight size={12} />
                  </span>
                )}
              </div>
              <CompactRow key={selectedTech ?? "all"} projects={compact} numberOf={numberOf} />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
