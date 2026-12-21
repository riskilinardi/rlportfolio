import { experience } from "@/data/experience";
import type { ExperienceType } from "@/types";
import { Reveal } from "@/components/ui/Reveal";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { NoWrapParts } from "@/components/ui/NoWrapParts";

const typeMeta: Record<ExperienceType, { label: string; dot: string }> = {
  work: { label: "Work", dot: "bg-accent" },
  education: { label: "Education", dot: "bg-emerald-400" },
  projects: { label: "Projects", dot: "bg-amber-400" },
};

/** A row per entry, dates on the left, with hairlines between. */
export function Experience() {
  return (
    <section id="experience" className="relative px-6 md:px-10 py-20 md:py-24">
      <div className="max-w-7xl mx-auto">
        <Reveal>
          <div className="mb-12 md:mb-16">
            <Eyebrow file="experience.md" />
            <h2 className="text-4xl md:text-6xl text-white font-light font-display leading-tight">
              How I got here.
            </h2>
          </div>
        </Reveal>

        <ol className="border-t border-white/[0.08]">
          {experience.map((item) => {
            const meta = typeMeta[item.type];
            return (
              <li key={item.id} className="border-b border-white/[0.08]">
                <Reveal>
                  <div className="group grid md:grid-cols-[13rem_minmax(0,1fr)] gap-x-10 gap-y-3 py-8 md:py-10">
                    <div className="flex md:flex-col gap-x-4 gap-y-2 text-sm">
                      <span className="font-mono text-accent-light">{item.period}</span>
                      <span className="inline-flex items-center gap-2 text-charcoal-muted-deep">
                        <span className={`w-1.5 h-1.5 rounded-full ${meta.dot}`} />
                        {meta.label}
                      </span>
                    </div>

                    <div className="max-w-3xl">
                      <h3
                        className={`text-2xl md:text-3xl text-white font-light font-display leading-tight group-hover:text-accent-light transition-colors ${
                          item.company ? "mb-1.5" : "mb-3"
                        }`}
                      >
                        {item.role}
                      </h3>

                      {item.company && (
                        <div className="text-sm text-charcoal-muted mb-4">
                          <NoWrapParts text={item.company} />
                          {item.location && (
                            <>
                              {" "}
                              <span className="whitespace-nowrap text-charcoal-muted-deep">
                                <span className="mx-1">·</span> {item.location}
                              </span>
                            </>
                          )}
                        </div>
                      )}

                      <p className="text-sm md:text-base text-charcoal-muted leading-relaxed mb-4 last:mb-0">
                        {item.description}
                      </p>

                      {item.tech && item.tech.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {item.tech.map((t) => (
                            <span
                              key={t}
                              className="px-2 py-0.5 rounded-md text-[11px] font-mono bg-white/5 text-charcoal-muted border border-white/5"
                            >
                              {t}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </Reveal>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
