import Image from "next/image";
import type { Project } from "@/types";
import { CardFrame, ProjectDetails, ProjectLabel, type TechFilter } from "./parts";

function hostname(url?: string) {
  if (!url) return undefined;
  try {
    return new URL(url).hostname;
  } catch {
    return undefined;
  }
}

/** The screenshot, in a browser frame (phone screenshots bring their own frames). */
export function ProjectVisual({ project }: { project: Project }) {
  if (!project.image || !project.imageSize) return null;
  const screenshot = (
    <Image
      src={project.image}
      alt={project.imageAlt ?? `${project.title} screenshot`}
      width={project.imageSize.width}
      height={project.imageSize.height}
      sizes="(max-width: 1024px) 100vw, 40vw"
      className="block w-full h-auto"
    />
  );

  if (project.type === "mobile") return <div className="rounded-xl overflow-hidden">{screenshot}</div>;

  return (
    <div className="group/visual rounded-xl overflow-hidden border border-white/10 bg-charcoal-bg shadow-[0_20px_60px_-20px_rgba(0,0,0,0.6)]">
      <div className="flex items-center gap-1.5 px-3 py-2 border-b border-white/5 bg-white/[0.02]">
        <span className="w-2 h-2 rounded-full bg-white/10" />
        <span className="w-2 h-2 rounded-full bg-white/10" />
        <span className="w-2 h-2 rounded-full bg-white/10" />
        <span className="ml-2 font-mono text-[10px] text-charcoal-muted-deep truncate">
          {hostname(project.links?.live) ?? project.title}
        </span>
      </div>
      <div className="relative">
        {screenshot}
        {project.lightImage && (
          // A white page would glare on the dark one; it brightens when you point at it.
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-charcoal-bg/45 transition-opacity duration-500 group-hover/visual:opacity-0"
          />
        )}
      </div>
    </div>
  );
}

/** One project at full size: a card with the picture on top, or on wide screens, open and side by side. */
export function ProjectCard({
  project,
  number,
  filter,
}: {
  project: Project;
  number: number;
  filter: TechFilter;
}) {
  return (
    <CardFrame id={`project-${project.id}`} open>
      <div className="relative rounded-3xl p-6 md:p-10 grid gap-8 items-center bg-charcoal-surface lg:bg-transparent lg:rounded-none lg:p-0 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-14 xl:gap-20">
        <div className="lg:order-last">
          <ProjectVisual project={project} />
        </div>
        <div>
          <ProjectLabel project={project} number={number} />
          <h4 className="text-3xl md:text-5xl text-white font-light font-display mb-3 leading-tight">
            {project.title}
          </h4>
          <p className="text-lg md:text-xl text-white font-medium leading-snug text-pretty mb-6">
            {project.tagline}
          </p>
          <ProjectDetails project={project} filter={filter} />
        </div>
      </div>
    </CardFrame>
  );
}
