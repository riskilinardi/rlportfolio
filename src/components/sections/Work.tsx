"use client";

import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { projectGroups, projects, shippedProjects } from "@/data/projects";
import { usesTech } from "@/data/stack";
import { Reveal } from "@/components/ui/Reveal";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { scrollToId } from "@/lib/actions";
import type { Project } from "@/types";
import { CompactRow } from "./work/CompactRow";
import type { TechFilter } from "./work/parts";
import { ProjectCard } from "./work/ProjectCard";
import { ProjectList } from "./work/ProjectList";
import { StackFilter } from "./work/StackFilter";

const NUMBER_WORDS = ["Zero", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];
const inWords = (n: number) => NUMBER_WORDS[n] ?? String(n);
const numberOf = (project: Project) => projects.indexOf(project) + 1;

const inProgress = projects.filter((p) => p.status === "in-progress");

/** A group's name, with a line running off to the right. On phones, a hint that its row swipes. */
function GroupTitle({ title, swipeHint }: { title: string; swipeHint: boolean }) {
  return (
    <div className="flex items-center gap-5 mb-6 lg:mb-8">
      <h3 className="font-display italic text-xl md:text-2xl text-accent-light">{title}</h3>
      <span aria-hidden="true" className="h-px flex-1 bg-gradient-to-r from-accent/40 to-transparent" />
      {swipeHint && (
        <span aria-hidden="true" className="lg:hidden inline-flex items-center gap-1.5 text-sm text-charcoal-muted-deep">
          Swipe
          <ArrowRight size={12} />
        </span>
      )}
    </div>
  );
}

export function Work() {
  const [selectedTech, setSelectedTech] = useState<string | null>(null);

  const visible = selectedTech ? projects.filter((p) => usesTech(p, selectedTech)) : projects;
  const groups = projectGroups
    .map((group) => ({ ...group, projects: visible.filter((p) => p.group === group.id) }))
    .filter((group) => group.projects.length > 0);
  // Once you've swiped one row, you know the others do too.
  const firstRow = groups.find((group) => group.projects.length > 1);

  const toggleTech = (tech: string) =>
    setSelectedTech((current) => (current === tech ? null : tech));

  const filter: TechFilter = {
    selected: selectedTech,
    onSelect: (tech) => {
      toggleTech(tech);
      scrollToId("stack");
    },
  };

  return (
    <section id="work" className="relative px-6 md:px-10 py-20 md:py-24">
      <div className="max-w-7xl mx-auto">
        <Reveal>
          <div className="flex flex-wrap items-end justify-between gap-6 mb-10">
            <div>
              <Eyebrow file="projects.md" />
              <h2 className="text-4xl md:text-6xl text-white font-light font-display leading-tight">
                {inWords(shippedProjects.length)} things I&apos;ve shipped
                {inProgress.length > 0 && (
                  <>
                    , and{" "}
                    <a
                      href={`#project-${inProgress[0].id}`}
                      className="underline decoration-accent/50 decoration-1 underline-offset-8 hover:decoration-accent transition-colors"
                    >
                      {inWords(inProgress.length).toLowerCase()} on the way
                    </a>
                  </>
                )}
                .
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
              . Everything else I&apos;ve shipped has a live demo or source code you can poke at.
            </p>
          </div>
        </Reveal>

        <StackFilter
          selected={selectedTech}
          matches={visible.length}
          onSelect={toggleTech}
          onClear={() => setSelectedTech(null)}
        />

        <div className="space-y-16 lg:space-y-24">
          {groups.map((group) => {
            const row = (
              <CompactRow
                key={selectedTech ?? "all"}
                label={group.title}
                projects={group.projects}
                numberOf={numberOf}
                filter={filter}
              />
            );
            return (
              <div key={group.id} id={`work-${group.id}`} className="scroll-mt-24">
                <GroupTitle title={group.title} swipeHint={group === firstRow} />
                {group.id === "daily" ? (
                  group.projects.map((project) => (
                    <ProjectCard key={project.id} project={project} number={numberOf(project)} filter={filter} />
                  ))
                ) : group.id === "ai" ? (
                  <>
                    <div className="hidden lg:block">
                      <ProjectList projects={group.projects} numberOf={numberOf} filter={filter} />
                    </div>
                    <div className="lg:hidden">{row}</div>
                  </>
                ) : (
                  row
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
