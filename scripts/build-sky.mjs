// Builds public/sky.json, the stars behind the page, from the Yale Bright Star
// Catalogue (5th revised edition, Hoffleit and Warren 1991).
//
//   node scripts/build-sky.mjs path/to/bsc5.dat[.gz]
//
// The catalogue is one fixed-width line per star. A copy lives at
// http://tdc-www.harvard.edu/catalogs/bsc5.dat.gz (CDS VizieR V/50 too).
// It isn't kept in the repo: only the stars the page draws are.

import { readFileSync, writeFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { fileURLToPath } from "node:url";

/** The faintest stars kept: about what an eye sees under a dark sky. */
const MAG_LIMIT = 6.0;

/**
 * Stick figures, drawn by me in the traditional shapes. Stars are Bayer
 * letters ("Alp", "Gam2"), with the constellation added when it's another
 * one ("Alp And"). A letter without its digit means the brightest component.
 * Only constellations that rise well above Singapore's southern horizon.
 */
const FIGURES = [
  { con: "Ori", name: "Orion", alt: "the Hunter", lines: [["Alp", "Gam"], ["Alp", "Zet"], ["Gam", "Del"], ["Del", "Eps"], ["Eps", "Zet"], ["Zet", "Kap"], ["Del", "Bet"], ["Alp", "Lam"], ["Lam", "Gam"]] },
  { con: "CMa", name: "Canis Major", alt: "the Great Dog", lines: [["Bet", "Alp"], ["Alp", "Omi"], ["Omi", "Del"], ["Del", "Eps"], ["Eps", "Zet"], ["Del", "Eta"]] },
  { con: "CMi", name: "Canis Minor", alt: "the Little Dog", lines: [["Alp", "Bet"]] },
  { con: "Tau", name: "Taurus", alt: "the Bull", lines: [["Gam", "Del"], ["Del", "Eps"], ["Eps", "Bet"], ["Gam", "The"], ["The", "Alp"], ["Alp", "Zet"]] },
  { con: "Gem", name: "Gemini", alt: "the Twins", lines: [["Alp", "Bet"], ["Alp", "Tau"], ["Tau", "Eps"], ["Eps", "Mu"], ["Bet", "Del"], ["Del", "Zet"], ["Zet", "Gam"]] },
  { con: "Leo", name: "Leo", alt: "the Lion", lines: [["Alp", "Eta"], ["Eta", "Gam"], ["Gam", "Zet"], ["Zet", "Mu"], ["Mu", "Eps"], ["Gam", "Del"], ["Del", "Bet"], ["Bet", "The"], ["The", "Alp"]] },
  { con: "Vir", name: "Virgo", alt: "the Maiden", lines: [["Alp", "The"], ["The", "Gam"], ["Gam", "Eta"], ["Eta", "Bet"], ["Gam", "Del"], ["Del", "Eps"], ["Alp", "Zet"], ["Zet", "Del"]] },
  { con: "Boo", name: "Boötes", alt: "the Herdsman", lines: [["Alp", "Eps"], ["Eps", "Del"], ["Del", "Bet"], ["Bet", "Gam"], ["Gam", "Rho"], ["Rho", "Alp"], ["Alp", "Eta"], ["Alp", "Zet"]] },
  { con: "Crv", name: "Corvus", alt: "the Crow", lines: [["Gam", "Del"], ["Del", "Bet"], ["Bet", "Eps"], ["Eps", "Gam"], ["Eps", "Alp"]] },
  { con: "Cru", name: "Crux", alt: "the Southern Cross", lines: [["Alp", "Gam"], ["Bet", "Del"]] },
  { con: "Cen", name: "Centaurus", alt: "the Centaur", lines: [["Alp", "Bet"], ["Bet", "Eps"], ["Eps", "Gam"], ["Gam", "Del"], ["Eps", "Zet"], ["Zet", "Mu"], ["Mu", "The"], ["The", "Iot"], ["Zet", "Eta"], ["Eta", "Kap"]] },
  { con: "Mus", name: "Musca", alt: "the Fly", lines: [["Lam", "Eps"], ["Eps", "Alp"], ["Alp", "Bet"], ["Alp", "Gam"], ["Bet", "Del"]] },
  { con: "Lib", name: "Libra", alt: "the Scales", lines: [["Alp", "Bet"], ["Bet", "Gam"], ["Gam", "Alp"], ["Alp", "Sig"], ["Gam", "Ups"]] },
  { con: "Sco", name: "Scorpius", alt: "the Scorpion", lines: [["Bet", "Del"], ["Del", "Pi"], ["Del", "Sig"], ["Sig", "Alp"], ["Alp", "Tau"], ["Tau", "Eps"], ["Eps", "Mu"], ["Mu", "Zet"], ["Zet", "Eta"], ["Eta", "The"], ["The", "Iot"], ["Iot", "Kap"], ["Kap", "Lam"], ["Lam", "Ups"]] },
  { con: "Oph", name: "Ophiuchus", alt: "the Serpent Bearer", lines: [["Alp", "Kap"], ["Kap", "Del"], ["Del", "Eps"], ["Eps", "Zet"], ["Zet", "Eta"], ["Eta", "Nu"], ["Nu", "Bet"], ["Bet", "Alp"], ["Eta", "The"]] },
  { con: "Sgr", name: "Sagittarius", alt: "the Archer", lines: [["Gam", "Del"], ["Del", "Eps"], ["Eps", "Gam"], ["Del", "Lam"], ["Lam", "Phi"], ["Phi", "Del"], ["Phi", "Sig"], ["Sig", "Tau"], ["Tau", "Zet"], ["Zet", "Phi"], ["Zet", "Eps"]] },
  { con: "CrA", name: "Corona Australis", alt: "the Southern Crown", lines: [["Eps", "Gam"], ["Gam", "Alp"], ["Alp", "Bet"], ["Bet", "Del"], ["Del", "Zet"], ["Zet", "The"]] },
  { con: "Ara", name: "Ara", alt: "the Altar", lines: [["Alp", "Eps"], ["Eps", "Zet"], ["Zet", "Eta"], ["Eta", "Del"], ["Del", "Gam"], ["Gam", "Bet"], ["Bet", "Alp"], ["Alp", "The"]] },
  { con: "TrA", name: "Triangulum Australe", alt: "the Southern Triangle", lines: [["Alp", "Bet"], ["Bet", "Gam"], ["Gam", "Alp"]] },
  { con: "Aql", name: "Aquila", alt: "the Eagle", lines: [["Gam", "Alp"], ["Alp", "Bet"], ["Bet", "Eta"], ["Eta", "The"], ["Alp", "Del"], ["Del", "Lam"], ["Del", "Zet"]] },
  { con: "Cap", name: "Capricornus", alt: "the Sea Goat", lines: [["Alp", "Bet"], ["Bet", "Psi"], ["Psi", "Ome"], ["Ome", "Zet"], ["Zet", "Del"], ["Del", "Gam"], ["Gam", "Iot"], ["Iot", "The"], ["The", "Alp"]] },
  { con: "Gru", name: "Grus", alt: "the Crane", lines: [["Gam", "Lam"], ["Lam", "Del"], ["Del", "Bet"], ["Bet", "Eps"], ["Eps", "Zet"], ["Alp", "Bet"], ["Bet", "Iot"], ["Iot", "The"]] },
  { con: "Peg", name: "Pegasus", alt: "the Winged Horse", lines: [["Alp", "Bet"], ["Bet", "Alp And"], ["Alp And", "Gam"], ["Gam", "Alp"], ["Alp", "Zet"], ["Zet", "The"], ["The", "Eps"]] },
  { con: "Car", name: "Carina", alt: "the Keel", lines: [["Alp", "Chi"], ["Chi", "Eps"], ["Eps", "Iot"], ["Iot", "Ups"], ["Ups", "The"], ["The", "Ome"], ["Ome", "Bet"], ["Bet", "Eps"]] },
  { con: "Vel", name: "Vela", alt: "the Sails", lines: [["Gam", "Del"], ["Del", "Kap"], ["Kap", "Phi"], ["Phi", "Mu"], ["Mu", "Psi"], ["Psi", "Lam"], ["Lam", "Gam"]] },
  { con: "Lep", name: "Lepus", alt: "the Hare", lines: [["Mu", "Alp"], ["Alp", "Bet"], ["Bet", "Eps"], ["Eps", "Mu"], ["Alp", "Zet"], ["Zet", "Eta"], ["Bet", "Gam"], ["Gam", "Del"], ["Del", "Eta"]] },
  { con: "Col", name: "Columba", alt: "the Dove", lines: [["Eps", "Alp"], ["Alp", "Bet"], ["Bet", "Gam"], ["Gam", "Del"], ["Bet", "Eta"]] },
  { con: "Cyg", name: "Cygnus", alt: "the Swan", lines: [["Alp", "Gam"], ["Gam", "Eta"], ["Eta", "Bet"], ["Del", "Gam"], ["Gam", "Eps"], ["Eps", "Zet"], ["Del", "Iot"]] },
  { con: "Lyr", name: "Lyra", alt: "the Lyre", lines: [["Alp", "Eps"], ["Eps", "Zet"], ["Zet", "Alp"], ["Zet", "Del"], ["Del", "Gam"], ["Gam", "Bet"], ["Bet", "Zet"]] },
  { con: "Sge", name: "Sagitta", alt: "the Arrow", lines: [["Alp", "Del"], ["Bet", "Del"], ["Del", "Gam"]] },
  { con: "Del", name: "Delphinus", alt: "the Dolphin", lines: [["Alp", "Bet"], ["Bet", "Del"], ["Del", "Gam"], ["Gam", "Alp"], ["Bet", "Eps"]] },
  { con: "Her", name: "Hercules", alt: "the Hero", lines: [["Eps", "Zet"], ["Zet", "Eta"], ["Eta", "Pi"], ["Pi", "Eps"], ["Zet", "Bet"], ["Bet", "Gam"], ["Eps", "Del"], ["Del", "Alp"]] },
  { con: "CrB", name: "Corona Borealis", alt: "the Northern Crown", lines: [["The", "Bet"], ["Bet", "Alp"], ["Alp", "Gam"], ["Gam", "Del"], ["Del", "Eps"], ["Eps", "Iot"]] },
  { con: "UMa", name: "Ursa Major", alt: "the Plough", lines: [["Eta", "Zet"], ["Zet", "Eps"], ["Eps", "Del"], ["Del", "Alp"], ["Alp", "Bet"], ["Bet", "Gam"], ["Gam", "Del"]] },
  { con: "Cas", name: "Cassiopeia", alt: "the Queen", lines: [["Eps", "Del"], ["Del", "Gam"], ["Gam", "Alp"], ["Alp", "Bet"]] },
  { con: "And", name: "Andromeda", alt: "the Chained Princess", lines: [["Alp", "Del"], ["Del", "Bet"], ["Bet", "Gam"], ["Bet", "Mu"]] },
  { con: "Ari", name: "Aries", alt: "the Ram", lines: [["Alp", "Bet"], ["Bet", "Gam"]] },
  { con: "Tri", name: "Triangulum", alt: "the Triangle", lines: [["Alp", "Bet"], ["Bet", "Gam"], ["Gam", "Alp"]] },
  { con: "Aur", name: "Auriga", alt: "the Charioteer", lines: [["Alp", "Bet"], ["Bet", "The"], ["The", "Bet Tau"], ["Bet Tau", "Iot"], ["Iot", "Alp"]] },
  { con: "Cnc", name: "Cancer", alt: "the Crab", lines: [["Alp", "Del"], ["Del", "Gam"], ["Gam", "Iot"], ["Del", "Bet"]] },
  { con: "Hya", name: "Hydra", alt: "the Water Snake", lines: [["Del", "Sig"], ["Sig", "Eta"], ["Eta", "Eps"], ["Eps", "Del"], ["Eps", "Zet"], ["Zet", "The"], ["The", "Iot"], ["Iot", "Alp"]] },
  { con: "Cet", name: "Cetus", alt: "the Whale", lines: [["Bet", "Eta"], ["Eta", "The"], ["The", "Zet"], ["Zet", "Tau"], ["Tau", "Bet"], ["Bet", "Iot"]] },
  { con: "Psc", name: "Pisces", alt: "the Fishes", lines: [["Gam", "Kap"], ["Kap", "Lam"], ["Lam", "Iot"], ["Iot", "The"], ["The", "Gam"]] },
];

/** A line longer than this (degrees) is almost certainly a wrong letter. */
const MAX_LINE = 26;

const path = process.argv[2];
if (!path) {
  console.error("Usage: node scripts/build-sky.mjs path/to/bsc5.dat[.gz]");
  process.exit(1);
}
const raw = readFileSync(path);
const text = (path.endsWith(".gz") ? gunzipSync(raw) : raw).toString("latin1");

const num = (s) => (s.trim() === "" ? NaN : Number(s));
const all = [];
for (const line of text.split(/\r?\n/)) {
  if (line.length < 114) continue;
  const mag = num(line.slice(102, 107));
  const raH = num(line.slice(75, 77));
  if (Number.isNaN(mag) || Number.isNaN(raH)) continue; // novae and other non-stars
  const ra = (raH + num(line.slice(77, 79)) / 60 + num(line.slice(79, 83)) / 3600) * 15;
  const decAbs = num(line.slice(84, 86)) + num(line.slice(86, 88)) / 60 + num(line.slice(88, 90)) / 3600;
  const dec = line[83] === "-" ? -decAbs : decAbs;
  const bv = num(line.slice(109, 114));
  all.push({
    hr: num(line.slice(0, 4)),
    bayer: line.slice(7, 10).trim(),
    digit: line.slice(10, 11).trim(),
    con: line.slice(11, 14).trim(),
    ra, dec, mag,
    bv: Number.isNaN(bv) ? 0.6 : bv,
  });
}

// Brightest first, so a phone can take just the first part of the list.
const kept = all.filter((s) => s.mag <= MAG_LIMIT).sort((a, b) => a.mag - b.mag);
const indexOf = new Map(kept.map((s, i) => [s, i]));

function find(ref, con) {
  const [letter, other] = ref.split(" ");
  const inCon = other ?? con;
  const bayer = letter.replace(/\d$/, "");
  const digit = letter.match(/\d$/)?.[0];
  const matches = kept.filter(
    (s) => s.con === inCon && s.bayer === bayer && (!digit || s.digit === digit),
  );
  if (!matches.length) throw new Error(`No star "${ref}" in ${inCon}`);
  return matches[0]; // the brightest, as kept is sorted
}

const rad = Math.PI / 180;
const separation = (a, b) =>
  Math.acos(
    Math.min(1, Math.sin(a.dec * rad) * Math.sin(b.dec * rad) +
      Math.cos(a.dec * rad) * Math.cos(b.dec * rad) * Math.cos((a.ra - b.ra) * rad)),
  ) / rad;

let problems = 0;
const figures = FIGURES.map(({ con, name, alt, lines }) => {
  const l = [];
  for (const [p, q] of lines) {
    try {
      const a = find(p, con);
      const b = find(q, con);
      const d = separation(a, b);
      if (d > MAX_LINE) {
        console.error(`${name}: ${p}–${q} is ${d.toFixed(1)}°, too long`);
        problems++;
      }
      l.push(indexOf.get(a), indexOf.get(b));
    } catch (e) {
      console.error(`${name}: ${e.message}`);
      problems++;
    }
  }
  return { name, alt, l };
});
if (problems) process.exit(1);

// Positions to 0.01° (36 arcseconds), magnitude and colour to 0.1.
const stars = kept.flatMap((s) => [
  Math.round(s.ra * 100),
  Math.round(s.dec * 100),
  Math.round(s.mag * 10),
  Math.round(s.bv * 10),
]);

const out = fileURLToPath(new URL("../public/sky.json", import.meta.url));
writeFileSync(
  out,
  JSON.stringify({
    source: "Yale Bright Star Catalogue, 5th revised edition (Hoffleit and Warren 1991)",
    format: "stars: ra×100, dec×100 (degrees, J2000), magnitude×10, B−V×10, brightest first; figures: pairs of star indices",
    stars,
    figures,
  }),
);
console.log(`${kept.length} stars to magnitude ${MAG_LIMIT}, ${figures.length} figures → ${out}`);
