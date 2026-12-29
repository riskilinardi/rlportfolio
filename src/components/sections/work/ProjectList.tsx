"use client";

import { useId, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown } from "lucide-react";
import type { Project } from "@/types";
import { ProjectDetails, type TechFilter } from "./parts";
import { ProjectVisual } from "./ProjectCard";

/** Projects as a list with one open at a time, its details under its name and its picture beside the list. */
export function ProjectList({
  projects,
  numberOf,
  filter,
}: {
  projects: Project[];
  numberOf: (p: Project) => number;
  filter: TechFilter;
}) {
  const [openId, setOpenId] = useState(projects[0].id);
  const listId = useId();
  // The filter can take the open project away.
  const open = projects.find((p) => p.id === openId) ?? projects[0];

  return (
    <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] gap-14 xl:gap-20 items-start">
      <ul>
        {projects.map((project) => {
          const isOpen = project === open;
          const panelId = `${listId}-${project.id}`;
          return (
            <li key={project.id} className="border-b border-white/10 first:border-t">
              <div className="group/row relative py-5">
                <div className="flex items-baseline gap-4">
                  <span className="font-mono text-[13px] text-accent">
                    / {String(numberOf(project)).padStart(2, "0")}
                  </span>
                  <h4 className="flex-1 text-3xl font-light font-display leading-tight">
                    <button
                      type="button"
                      onClick={() => setOpenId(project.id)}
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      // One is always open, so the open one can't be closed.
                      aria-disabled={isOpen}
                      className={`text-left transition-colors after:absolute after:inset-0 ${
                        isOpen ? "text-white cursor-default" : "text-charcoal-text group-hover/row:text-accent-light"
                      }`}
                    >
                      {project.title}
                    </button>
                  </h4>
                  <span className="text-[13px] text-charcoal-muted-deep">{project.label.join(" · ")}</span>
                  <ChevronDown
                    aria-hidden="true"
                    size={16}
                    className={`self-center text-charcoal-muted transition-[rotate,opacity] duration-300 ${
                      isOpen ? "rotate-180 opacity-30" : ""
                    }`}
                  />
                </div>
                <p
                  className={`mt-2 leading-snug text-pretty transition-colors ${
                    isOpen ? "text-lg text-white font-medium" : "text-sm text-charcoal-muted"
                  }`}
                >
                  {project.tagline}
                </p>
              </div>
              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    id={panelId}
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                    className="overflow-hidden"
                  >
                    <div className="pb-8">
                      <ProjectDetails project={project} filter={filter} />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </li>
          );
        })}
      </ul>

      <div data-sky-ignore className="sticky top-28 grid items-start">
        <div
          aria-hidden="true"
          className="absolute -inset-16 -z-10"
          style={{ background: "radial-gradient(closest-side, rgba(124, 178, 255, 0.14), transparent)" }}
        />
        {projects.map((project) => (
          <div
            key={project.id}
            aria-hidden={project !== open}
            className={`[grid-area:1/1] transition-[opacity,scale] duration-500 ease-out ${
              project === open ? "opacity-100" : "opacity-0 scale-[0.97] pointer-events-none"
            }`}
          >
            <ProjectVisual project={project} />
          </div>
        ))}
      </div>
    </div>
  );
}
