export type ProjectType = "web" | "mobile" | "desktop" | "ai";

export interface ProjectLinks {
  live?: string;
  github?: string;
}

/** A number or outcome shown large on the card. */
export interface ProjectMetric {
  value: string;
  label: string;
}

export interface Project {
  id: string;
  title: string;
  /** Label parts shown above the title, joined with a middle dot. */
  label: string[];
  /** Turns the first label part into a status pill. In-progress projects don't count as shipped. */
  status?: "live" | "in-progress";
  /** Large projects get a full-width card; compact ones share a row. */
  size: "large" | "compact";
  type: ProjectType;
  tagline: string;
  metric?: ProjectMetric;
  /** One line under the metric. Compact cards only. */
  story?: string;
  /** Short bullets. Compact cards fold them into "Under the hood". */
  highlights: string[];
  note?: string;
  underTheHood?: string[];
  tech: string[];
  links?: ProjectLinks;
  /** Screenshot path, plus its real size so the frame keeps its shape. */
  image?: string;
  imageSize?: { width: number; height: number };
  /** A light screenshot: dimmed on the dark page until you point at its card. */
  lightImage?: boolean;
}

export type ExperienceType = "work" | "education" | "projects";

export interface ExperienceItem {
  id: string;
  role: string;
  company?: string;
  location?: string;
  period: string;
  description: string;
  tech?: string[];
  type: ExperienceType;
}

export interface Award {
  title: string;
  year: string;
  issuer: string;
  detail?: string;
  /** How bright its star is in About, like a real star's magnitude: 0 is the brightest, 3 the faintest. */
  magnitude?: 0 | 1 | 2 | 3;
}

export type SocialPlatform = "github" | "linkedin" | "email";

export interface SocialLink {
  platform: SocialPlatform;
  url: string;
  label: string;
}

export interface Stat {
  value: string;
  label: string;
  /** Shows a pulsing green dot beside the value. */
  live?: boolean;
  href?: string;
}

export interface SiteConfig {
  name: string;
  description: string;
  url: string;
  location: string;
  availableForWork: boolean;
  /** The headline fact in the hero's short version. */
  currentStatus: string;
  school: string;
  email: string;
  resume: string;
  socials: SocialLink[];
  stats: Stat[];
  bio: string[];
  /** Life away from the keyboard: under the bio in About. */
  offKeyboard: string;
  photo: string;
  /** Written on the bottom of the polaroid in About. */
  photoCaption: string;
  /** Under the hero's stats: what the stars behind the page are. */
  skyNote: string;
}
