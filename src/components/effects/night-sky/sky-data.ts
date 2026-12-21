import { equatorial, galactic, seeded } from "./astro";

/*
 * The stars: real ones from public/sky.json (built by scripts/build-sky.mjs
 * from the Yale Bright Star Catalogue), then faint made-up "dust" along the
 * Milky Way, too faint for the catalogue but what makes the band look full.
 */

export interface Figure {
  name: string;
  alt: string;
  /** Pairs of star indices. */
  lines: number[];
  /** Each star once. */
  stars: number[];
}

export interface Stars {
  count: number;
  /** Directions, three numbers a star. */
  xyz: Float32Array;
  magnitude: Float32Array;
  /** An index into COLOURS. */
  colour: Uint8Array;
  figures: Figure[];
}

interface SkyFile {
  stars: number[];
  figures: { name: string; alt: string; l: number[] }[];
}

/** From blue-white hot stars to orange cool ones, kept soft. */
export const COLOURS: [number, number, number][] = [
  [172, 196, 255],
  [206, 222, 255],
  [244, 246, 255],
  [255, 241, 222],
  [255, 220, 186],
  [255, 199, 160],
];

const colourOf = (bv: number) =>
  bv < -0.05 ? 0 : bv < 0.25 ? 1 : bv < 0.6 ? 2 : bv < 1 ? 3 : bv < 1.4 ? 4 : 5;

/**
 * How bright the Milky Way is at galactic longitude `l`: brightest towards
 * the centre in Sagittarius, with the bright southern stretch through Carina
 * and Crux, and Cygnus in the north.
 */
export function milkyWay(l: number) {
  const toCentre = Math.min(l, 360 - l);
  return (
    0.35 +
    0.65 * Math.exp(-((toCentre / 45) ** 2)) +
    0.3 * Math.exp(-(((l - 295) / 30) ** 2)) +
    0.2 * Math.exp(-(((l - 75) / 22) ** 2))
  );
}

export async function loadStars(
  url: string,
  { maxMagnitude, dust }: { maxMagnitude: number; dust: number },
): Promise<Stars> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Couldn't load the stars (${response.status})`);
  const file = (await response.json()) as SkyFile;

  // Brightest first, so the faint end can simply be left off.
  let real = 0;
  while (real < file.stars.length / 4 && file.stars[real * 4 + 2] / 10 <= maxMagnitude) real++;

  const count = real + dust;
  const xyz = new Float32Array(count * 3);
  const magnitude = new Float32Array(count);
  const colour = new Uint8Array(count);

  for (let i = 0; i < real; i++) {
    const [ra, dec, mag, bv] = file.stars.slice(i * 4, i * 4 + 4);
    xyz.set(equatorial(ra / 100, dec / 100), i * 3);
    magnitude[i] = mag / 10;
    colour[i] = colourOf(bv / 10);
  }

  const random = seeded(1835);
  for (let i = real; i < count; i++) {
    let l = 0;
    do l = random() * 360;
    while (random() * 1.35 > milkyWay(l));
    // Most hug the plane; some spread wider, so the band has soft edges.
    const spread = random() < 0.3 ? 14 : 5.5;
    const b = Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random()) * spread;
    xyz.set(galactic(l, b), i * 3);
    magnitude[i] = 6.2 + random() * 1.6;
    const r = random();
    colour[i] = r < 0.2 ? 1 : r < 0.75 ? 2 : r < 0.93 ? 3 : 4;
  }

  const figures = file.figures.map(({ name, alt, l }) => {
    const lines: number[] = [];
    for (let i = 0; i < l.length; i += 2) {
      if (l[i] < real && l[i + 1] < real) lines.push(l[i], l[i + 1]);
    }
    return { name, alt, lines, stars: [...new Set(lines)] };
  });

  return { count, xyz, magnitude, colour, figures: figures.filter((f) => f.lines.length) };
}
