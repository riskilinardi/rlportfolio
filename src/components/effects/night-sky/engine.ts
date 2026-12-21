import {
  RAD,
  cameraMatrix,
  galactic,
  horizonMatrix,
  localSiderealTime,
  multiply,
  type Mat3,
} from "./astro";
import { CALL_OFF_SCROLL, type StarTargets } from "@/lib/sky";
import { COLOURS, milkyWay, type Figure, type Stars } from "./sky-data";

/*
 * Draws the sky over Singapore on a 2D canvas. The view is a stereographic
 * projection (it keeps constellation shapes true): at the top of the page
 * you look high up, and scrolling lowers your gaze until the horizon comes
 * up at the end, where it gets light. The mouse turns your head a little.
 *
 * Near the pointer, faint stars come up as if your eyes were adjusting, and
 * constellations draw themselves with their names. Clicking empty sky sends
 * a ripple through the stars. A shooting star crosses now and then.
 */

export interface SkyOptions {
  /** A fixed moment (ms) to show the sky at, or null for now. */
  pinnedTime: number | null;
  fonts: { display: string; sans: string };
}

/** How the sky comes in: after the intro the view tilts up into it; otherwise it fades in. */
export type RevealMode = "lookUp" | "fade";

export interface Sky extends StarTargets {
  setStars(stars: Stars): void;
  reveal(mode: RevealMode): void;
  shoot(): void;
  destroy(): void;
}

/** Gaze altitude (degrees) at the top of the page. */
const ALT_TOP = 72;
/** Field of view across the screen's longer side, in degrees. */
const FOV = 110;
/** Where the line of sight meets the screen, as fractions of it. */
const CENTRE_Y = 0.45;
/** At the end of the page, the horizon is this far down the screen. */
const HORIZON_END = 0.86;
/** Stars brighter than this get a glow. */
const GLOW_MAG = 3.2;

/*
 * After the intro you look up from the screen: the view starts low, with the
 * horizon near the bottom, and tilts up to where the page starts. Scrolling
 * then brings it back down to the horizon at the end.
 */
/** Where the horizon starts, as a fraction of the screen's height. */
const LOOK_UP_FROM = 0.9;
/** How long the tilt takes, in seconds. */
const LOOK_UP_TIME = 1.9;
/** The faint stars fill in as it tilts: when a star of magnitude `m` starts to show. */
const comesOutAt = (m: number) => 0.05 + 0.18 * Math.max(0, m - 1);
/**
 * Some of the intro's particles fly on to the brightest stars, which come out
 * as they land. The rest of the sky holds back this long, so it fills in
 * around them.
 */
const HOLD_BACK = 0.4;
/** How long a star takes to come out once its particle has landed. */
const LANDING_FADE = 0.4;
/**
 * Then it shines as brightly as the particle did for SHINE_HOLD seconds, and
 * settles to its own brightness over SHINE_SETTLE.
 */
const SHINE = 0.7;
const SHINE_HOLD = 1;
const SHINE_SETTLE = 3;

/*
 * Text on the page (any element in these holding text of its own). The sky
 * keeps quiet behind it: the Milky Way, constellation lines and the dawn fade
 * there (the stars stay), a constellation only draws itself in clear sky, and
 * pointing at text doesn't wake the sky. Anything inside [data-sky-ignore]
 * doesn't count (Work's pinned screenshots move with the scroll).
 */
const QUIET_IN = "main, footer";
/** Clear space kept around text, in px. */
const QUIET_PAD = 14;
/** How much fades behind text, at most. */
const QUIET_STRENGTH = 0.65;
/** The fade's edge, in mask pixels: wide, so it never reads as a box. */
const QUIET_SOFTNESS = 7;
/** The fade is drawn at this fraction of full size: it's soft anyway. */
const MASK_SCALE = 1 / 8;

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (v: number) => {
  const c = clamp01(v);
  return c * c * (3 - 2 * c);
};
const ease = (v: number) => (v < 0.5 ? 4 * v * v * v : 1 - (2 - 2 * v) ** 3 / 2);
/** A per-frame rate, corrected for the time since the last frame. */
const rate = (perFrame: number, frames: number) => 1 - (1 - perFrame) ** frames;

const rgb = ([r, g, b]: [number, number, number]) => `rgb(${r},${g},${b})`;

function glowSprite([r, g, b]: [number, number, number], stops: [number, number][]) {
  const sprite = document.createElement("canvas");
  sprite.width = sprite.height = 64;
  const ctx = sprite.getContext("2d");
  if (ctx) {
    const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    for (const [at, alpha] of stops) gradient.addColorStop(at, `rgba(${r},${g},${b},${alpha})`);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 64, 64);
  }
  return sprite;
}

interface Ripple {
  x: number;
  y: number;
  t0: number;
}

interface Shot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  t0: number;
  life: number;
}

interface Showcase {
  figure: number;
  t0: number;
  /** When the lines are all drawn. */
  drawn: number;
  end: number;
  /** Where the page was scrolled to when it started. */
  scroll0: number;
  /** When scrolling cut it short: the page moved, so text could pass under it. */
  cut: number | null;
}

interface Box {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/** An element's place on the page, ignoring transforms (Reveal slides things in). */
function pageBox(el: HTMLElement): [number, number, number, number] | null {
  if (!el.offsetParent || el.offsetWidth === 0 || el.offsetHeight === 0) return null;
  let x = 0;
  let y = 0;
  for (let node: HTMLElement | null = el; node; node = node.offsetParent as HTMLElement | null) {
    x += node.offsetLeft;
    y += node.offsetTop;
  }
  return [x, y, el.offsetWidth, el.offsetHeight];
}

export function createSky(canvas: HTMLCanvasElement, options: SkyOptions): Sky {
  const context = canvas.getContext("2d");
  if (!context) {
    return { setStars() {}, reveal() {}, shoot() {}, destroy() {}, pick: () => [], land() {}, positions: () => new Float32Array(0) };
  }
  const ctx: CanvasRenderingContext2D = context;

  const root = document.documentElement;
  const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  let reduce = motionQuery.matches;

  const FILL = COLOURS.map(rgb);
  const sprites = COLOURS.map((c) =>
    glowSprite(c, [[0, 1], [0.1, 0.8], [0.3, 0.18], [1, 0]]),
  );
  const bandSprite = glowSprite([150, 164, 240], [[0, 1], [0.25, 0.7], [0.55, 0.25], [1, 0]]);

  // The Milky Way's glow: points along the galactic plane and either side of it.
  const band: { xyz: number[]; weight: number }[] = [];
  for (let l = 0; l < 360; l += 3) {
    for (const [b, w] of [[0, 1], [-6, 0.45], [6, 0.45]]) {
      band.push({ xyz: galactic(l, b), weight: w * milkyWay(l) });
    }
  }
  const bandCanvas = document.createElement("canvas");
  const bandCtx = bandCanvas.getContext("2d");
  let bandMatrix: Mat3 | null = null;

  // Text on the page (x, y, width, height in page px), and a soft mask of it.
  let quiet: number[] = [];
  let quietDirty = true;
  /** When the page last changed shape; it's measured once things settle. */
  let quietChanged = 0;
  const maskCanvas = document.createElement("canvas");
  const maskCtx = maskCanvas.getContext("2d");

  // Screen and view.
  let W = 0;
  let H = 0;
  let dpr = 1;
  let k = 1;
  let cx = 0;
  let cy = 0;
  let altEnd = 30;
  let altStart = 40;
  let maxScroll = 0;
  let azimuth = 180;

  // Stars and their state.
  let stars: Stars | null = null;
  let starsAt = 0;
  let sx = new Float32Array(0);
  let sy = new Float32Array(0);
  let alpha = new Float32Array(0);
  let size = new Float32Array(0);
  let projected = new Uint8Array(0);
  let adapt = new Float32Array(0);
  let figureLight = new Float32Array(0);
  let twinkleSpeed = new Float32Array(0);
  let twinklePhase = new Float32Array(0);
  /** Star indices grouped by colour, so the fill colour changes six times a frame. */
  let order = new Uint32Array(0);
  let colourStarts: number[] = [];
  let bright: number[] = [];
  let figureShow = new Float32Array(0);

  // Pointer.
  let mx = -9999;
  let my = -9999;
  let tmx = -9999;
  let tmy = -9999;
  let lastX = 0;
  let lastY = 0;
  let still = 0;
  let hasPointer = false;
  let touchUntil = 0;
  let lastPointerType = "mouse";
  let look = { az: 0, alt: 0 };

  // Timeline.
  let revealAt = -1;
  let revealMode: RevealMode = "fade";
  let pendingReveal: { mode: RevealMode; at: number } | null = null;
  let gaze = 0;
  let lastT = 0;
  let lastActive = 0;
  let raf = 0;
  let nextShot = 0;
  let showcase: Showcase | null = null;
  let showcaseDone = false;
  // Stars the intro's particles fly to, where they are on screen (x, y), and
  // when each one's particle lands.
  let picked: number[] = [];
  let pickedAt = new Float32Array(0);
  let landings: { star: number; at: number; shine: number }[] = [];
  let pickedScroll = 0;
  let holdBack = 0;
  let landedBy = 0;
  const ripples: Ripple[] = [];
  const shots: Shot[] = [];

  const now = () => performance.now() / 1000;
  const skyTime = () => options.pinnedTime ?? Date.now();

  function measure() {
    W = canvas.clientWidth;
    H = canvas.clientHeight;
    dpr = Math.min(window.devicePixelRatio || 1, W < 700 ? 2 : 1.75);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    bandCanvas.width = Math.max(1, Math.ceil(W / 4));
    bandCanvas.height = Math.max(1, Math.ceil(H / 4));
    bandMatrix = null;
    const long = Math.max(W, H);
    k = long / (4 * Math.tan((FOV * RAD) / 4));
    cx = W / 2;
    cy = H * CENTRE_Y;
    // The gaze that puts the horizon this far down the screen. A phone's
    // toolbar can cover the bottom of the canvas, so there it sits higher.
    const lift = W < 700 ? 0.06 : 0;
    const altFor = (horizonAt: number) => (2 * Math.atan(((horizonAt - lift - CENTRE_Y) * H) / (2 * k))) / RAD;
    altEnd = altFor(HORIZON_END);
    altStart = altFor(LOOK_UP_FROM);
    measureScroll();
  }

  function measureScroll() {
    maxScroll = Math.max(0, root.scrollHeight - window.innerHeight);
    quietDirty = true;
    quietChanged = now();
  }

  /** Measures again once the page has held still for a moment (an accordion opening, say). */
  function refreshQuiet() {
    if (quietDirty && (quiet.length === 0 || now() - quietChanged > 0.2)) measureQuiet();
  }

  /** Finds the text on the page and paints the soft mask the sky fades through. */
  function measureQuiet() {
    quietDirty = false;
    quiet = [];
    const seen = new Set<HTMLElement>();
    for (const scope of document.querySelectorAll<HTMLElement>(QUIET_IN)) {
      const walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const el = node.parentElement;
        if (!el || seen.has(el) || !node.textContent?.trim()) continue;
        seen.add(el);
        if (el.closest("[data-sky-ignore]")) continue;
        const box = pageBox(el);
        if (box) quiet.push(...box);
      }
    }
    if (!maskCtx) return;
    maskCanvas.width = Math.max(1, Math.ceil(W * MASK_SCALE));
    maskCanvas.height = Math.max(1, Math.ceil(root.scrollHeight * MASK_SCALE));
    // One path, so overlapping blocks don't add up; its shadow, pushed back
    // into view, gives the soft edges.
    const off = maskCanvas.width + 50;
    maskCtx.fillStyle = maskCtx.shadowColor = "#000";
    maskCtx.shadowBlur = QUIET_SOFTNESS;
    maskCtx.shadowOffsetX = off;
    maskCtx.beginPath();
    for (let i = 0; i < quiet.length; i += 4) {
      maskCtx.rect(
        (quiet[i] - QUIET_PAD) * MASK_SCALE - off,
        (quiet[i + 1] - QUIET_PAD) * MASK_SCALE,
        (quiet[i + 2] + QUIET_PAD * 2) * MASK_SCALE,
        (quiet[i + 3] + QUIET_PAD * 2) * MASK_SCALE,
      );
    }
    maskCtx.fill();
  }

  /** Whether a box on screen comes within `pad` px of any text. */
  function touchesText(box: Box, pad: number) {
    const top = window.scrollY;
    for (let i = 0; i < quiet.length; i += 4) {
      const y = quiet[i + 1] - top;
      if (
        box.right > quiet[i] - pad &&
        box.left < quiet[i] + quiet[i + 2] + pad &&
        box.bottom > y - pad &&
        box.top < y + quiet[i + 3] + pad
      ) {
        return true;
      }
    }
    return false;
  }

  /** Fades what's been drawn so far where the text is. */
  function quietBehindText(strength: number) {
    if (!maskCtx || quiet.length === 0 || strength < 0.01) return;
    const y0 = window.scrollY * MASK_SCALE;
    const from = Math.max(0, y0);
    const to = Math.min(maskCanvas.height, y0 + H * MASK_SCALE);
    // Safari draws nothing if the source reaches past the image, so clip it.
    if (to - from < 0.5) return;
    ctx.globalCompositeOperation = "destination-out";
    ctx.globalAlpha = strength;
    ctx.drawImage(
      maskCanvas,
      0, from, maskCanvas.width, to - from,
      0, (from - y0) / MASK_SCALE, maskCanvas.width / MASK_SCALE, (to - from) / MASK_SCALE,
    );
    ctx.globalCompositeOperation = "source-over";
  }

  const scrollProgress = () => (maxScroll > 0 ? clamp01(window.scrollY / maxScroll) : 0);

  function viewMatrix(az: number, alt: number, horizon: Mat3) {
    return multiply(cameraMatrix(az, alt), horizon);
  }

  /** Projects one star with a view matrix; null if it's behind or below the horizon. */
  function project(i: number, view: Mat3, horizon: Mat3): [number, number] | null {
    if (!stars) return null;
    const x = stars.xyz[i * 3];
    const y = stars.xyz[i * 3 + 1];
    const z = stars.xyz[i * 3 + 2];
    if (horizon[6] * x + horizon[7] * y + horizon[8] * z < Math.sin(6 * RAD)) return null;
    const f = view[6] * x + view[7] * y + view[8] * z;
    if (f < -0.25) return null;
    const s = (2 * k) / (1 + f);
    return [cx + (view[0] * x + view[1] * y + view[2] * z) * s, cy - (view[3] * x + view[4] * y + view[5] * z) * s];
  }

  function figureBox(figure: Figure, view: Mat3, horizon: Mat3): Box | null {
    let left = Infinity;
    let right = -Infinity;
    let top = Infinity;
    let bottom = -Infinity;
    for (const i of figure.stars) {
      const p = project(i, view, horizon);
      if (!p) return null;
      left = Math.min(left, p[0]);
      right = Math.max(right, p[0]);
      top = Math.min(top, p[1]);
      bottom = Math.max(bottom, p[1]);
    }
    return { left, right, top, bottom };
  }

  /** How worth showing a figure is: bigger, brighter ones first. */
  function figureValue(figure: Figure) {
    if (!stars) return 0;
    let brightest = 9;
    for (const i of figure.stars) brightest = Math.min(brightest, stars.magnitude[i]);
    return 1 + figure.lines.length / 12 + clamp01((2.5 - brightest) / 3);
  }

  const fits = (box: Box, margin: number) =>
    box.left > margin && box.right < W - margin && box.top > margin + 50 && box.bottom < H - margin;

  /** Faces the way with the most to see at the top of the page; south if it's a tie. */
  function chooseAzimuth() {
    if (!stars) return;
    const horizon = horizonMatrix(localSiderealTime(skyTime()));
    let best = -1;
    for (let step = 0; step < 12; step++) {
      const az = (180 + step * 30) % 360;
      const view = viewMatrix(az, ALT_TOP, horizon);
      let score = 0;
      for (const figure of stars.figures) {
        const box = figureBox(figure, view, horizon);
        if (box && fits(box, 30)) score += figureValue(figure);
      }
      if (score > best + 0.01) {
        best = score;
        azimuth = az;
      }
    }
  }

  function setStars(next: Stars) {
    stars = next;
    const n = next.count;
    sx = new Float32Array(n);
    sy = new Float32Array(n);
    alpha = new Float32Array(n);
    size = new Float32Array(n);
    projected = new Uint8Array(n);
    adapt = new Float32Array(n);
    figureLight = new Float32Array(n);
    twinkleSpeed = new Float32Array(n);
    twinklePhase = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      twinkleSpeed[i] = 0.6 + Math.random() * 1.8;
      twinklePhase[i] = Math.random() * Math.PI * 2;
      const m = next.magnitude[i];
      size[i] = Math.max(0.7, Math.min(2.9, 2.3 - m * 0.26));
    }
    const byColour = Array.from({ length: n }, (_, i) => i).sort((a, b) => next.colour[a] - next.colour[b]);
    order = Uint32Array.from(byColour);
    colourStarts = COLOURS.map((_, c) => {
      const start = byColour.findIndex((i) => next.colour[i] >= c);
      return start < 0 ? n : start;
    });
    colourStarts.push(n);
    bright = byColour.filter((i) => next.magnitude[i] < GLOW_MAG);
    figureShow = new Float32Array(next.figures.length);
    chooseAzimuth();
    starsAt = now();
    // Asked for before the stars had loaded. A tilt that starts once the page
    // is already in would only be in the way, so a late one fades instead.
    if (pendingReveal) {
      const { mode, at } = pendingReveal;
      startReveal(mode === "lookUp" && now() - at > 0.4 ? "fade" : mode);
      pendingReveal = null;
    }
    kick();
  }

  function startReveal(mode: RevealMode) {
    revealMode = mode;
    revealAt = now();
    nextShot = revealAt + 15 + Math.random() * 15;
    lastActive = revealAt;
    kick();
  }

  function reveal(mode: RevealMode) {
    if (revealAt >= 0 || pendingReveal) return;
    if (stars) startReveal(mode);
    else pendingReveal = { mode, at: now() };
  }

  /** The brightest stars in clear sky, as the view will be at the top of the page. */
  function pick(count: number, above: number) {
    picked = [];
    if (!stars || revealAt >= 0) return [];
    measureQuiet();
    const horizon = horizonMatrix(localSiderealTime(skyTime()));
    const view = viewMatrix(azimuth, ALT_TOP + (altEnd - ALT_TOP) * scrollProgress(), horizon);
    // Clear of the header, the screen's edges and a phone's toolbar.
    const bottom = Math.min(above, H, window.innerHeight - 40);
    const places: number[] = [];
    // Brightest first in the catalogue. Fainter than this, a particle would
    // seem to land on nothing.
    for (let i = 0; i < stars.count && picked.length < count && stars.magnitude[i] < 5.5; i++) {
      const p = project(i, view, horizon);
      if (!p) continue;
      const [x, y] = p;
      if (x < 30 || x > W - 30 || y < 90 || y > bottom) continue;
      if (touchesText({ left: x, right: x, top: y, bottom: y }, 20)) continue;
      picked.push(i);
      places.push(x, y);
    }
    pickedAt = Float32Array.from(places);
    pickedScroll = window.scrollY;
    return picked.map((_, j) => ({ x: places[j * 2], y: places[j * 2 + 1] }));
  }

  function land(delays: number[]) {
    const t = now();
    landings = picked.map((star, j) => ({ star, at: t + (delays[j] ?? 0), shine: 0 }));
    holdBack = landings.length ? HOLD_BACK : 0;
    landedBy = Math.max(0, ...landings.map((l) => l.at)) + LANDING_FADE;
  }

  function positions() {
    return pickedAt;
  }

  function spawnShot(t: number) {
    const fromLeft = Math.random() < 0.5;
    const angle = (12 + Math.random() * 22) * RAD;
    const speed = 850 + Math.random() * 450;
    shots.push({
      x: fromLeft ? Math.random() * W * 0.5 : W * 0.5 + Math.random() * W * 0.5,
      y: Math.random() * H * 0.35,
      vx: (fromLeft ? 1 : -1) * Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      t0: t,
      life: 0.7 + Math.random() * 0.4,
    });
  }

  function chooseShowcase(t: number, view: Mat3, horizon: Mat3) {
    showcaseDone = true;
    if (!stars || reduce) return;
    let best = 0;
    let pick = -1;
    const wide = W >= 900;
    refreshQuiet();
    stars.figures.forEach((figure, i) => {
      const box = figureBox(figure, view, horizon);
      if (!box || !fits(box, 40)) return;
      const span = Math.hypot(box.right - box.left, box.bottom - box.top);
      if (span < 90 || span > 0.75 * Math.min(W, H) + 120) return;
      // Only in clear sky, with room for its name below or above.
      const named = { ...box, top: box.top - 44, bottom: box.bottom + 50 };
      if (touchesText(named, 24)) return;
      let value = figureValue(figure);
      // The headline fills the left of a wide screen.
      if (wide && (box.left + box.right) / 2 > W * 0.5) value *= 1.3;
      if (value > best) {
        best = value;
        pick = i;
      }
    });
    if (pick < 0) return;
    const drawn = t + (stars.figures[pick].lines.length / 2) * 0.14 + 0.45;
    showcase = { figure: pick, t0: t, drawn, end: drawn + 5.5, scroll0: window.scrollY, cut: null };
  }

  function drawBand(view: Mat3, horizon: Mat3, opacity: number) {
    if (!bandCtx || opacity < 0.01) return;
    const last = bandMatrix;
    if (!last || view.some((v, i) => Math.abs(v - last[i]) > 3e-4)) {
      bandMatrix = view;
      const scale = bandCanvas.width / W;
      bandCtx.setTransform(1, 0, 0, 1, 0, 0);
      bandCtx.clearRect(0, 0, bandCanvas.width, bandCanvas.height);
      bandCtx.setTransform(scale, 0, 0, scale, 0, 0);
      for (const { xyz: [x, y, z], weight } of band) {
        const up = horizon[6] * x + horizon[7] * y + horizon[8] * z;
        if (up < -0.1) continue;
        const f = view[6] * x + view[7] * y + view[8] * z;
        if (f < -0.2) continue;
        const s = (2 * k) / (1 + f);
        const X = cx + (view[0] * x + view[1] * y + view[2] * z) * s;
        const Y = cy - (view[3] * x + view[4] * y + view[5] * z) * s;
        const r = 9 * RAD * s;
        if (X < -r || X > W + r || Y < -r || Y > H + r) continue;
        bandCtx.globalAlpha = weight * 0.15 * smooth((Math.asin(up) / RAD + 4) / 16);
        bandCtx.drawImage(bandSprite, X - r, Y - r, r * 2, r * 2);
      }
    }
    ctx.globalAlpha = opacity;
    ctx.drawImage(bandCanvas, 0, 0, W, H);
  }

  /**
   * The city's haze along the horizon, and dawn's colours as the page ends.
   * `city` turns the haze up: it's strongest when you look up from it after
   * the intro.
   */
  function drawHorizon(horizonY: number, dawn: number, opacity: number, city: number) {
    const top = horizonY - H * 0.5;
    if (top > H || opacity < 0.01) return;
    ctx.globalAlpha = opacity;
    // Twilight: the blue lifts, then purple and pink, then a thin line of
    // amber at the horizon. Any wider, the warm colours just look brown.
    const sky = ctx.createLinearGradient(0, top, 0, horizonY);
    sky.addColorStop(0, "rgba(70,100,210,0)");
    sky.addColorStop(0.5, `rgba(70,100,210,${0.12 * dawn})`);
    sky.addColorStop(0.78, `rgba(118,82,214,${0.16 * dawn})`);
    sky.addColorStop(0.9, `rgba(222,96,158,${0.01 * city + 0.24 * dawn})`);
    sky.addColorStop(0.97, `rgba(255,142,92,${0.025 * city + 0.42 * dawn})`);
    sky.addColorStop(1, `rgba(255,204,140,${0.035 * city + 0.6 * dawn})`);
    ctx.fillStyle = sky;
    ctx.fillRect(0, top, W, horizonY - top);
    // Below the horizon the glow drops away fast, into the city.
    const below = H * 0.05;
    const glow = ctx.createLinearGradient(0, horizonY, 0, horizonY + below);
    glow.addColorStop(0, `rgba(255,204,140,${0.035 * city + 0.6 * dawn})`);
    glow.addColorStop(0.3, `rgba(255,142,92,${0.02 * city + 0.24 * dawn})`);
    glow.addColorStop(1, "rgba(255,142,92,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, horizonY, W, below);
  }

  function drawLabel(figure: Figure, box: Box, a: number) {
    const x = Math.min(W - 90, Math.max(90, (box.left + box.right) / 2));
    // Below the figure if there's room, else above; never over text.
    const spot = (y: number) => ({ left: x - 80, right: x + 80, top: y - 16, bottom: y + 22 });
    const below = box.bottom + 26;
    const above = box.top - 30;
    let y: number;
    if (below + 20 < H - 8 && !touchesText(spot(below), 8)) y = below;
    else if (above > 70 && !touchesText(spot(above), 8)) y = above;
    else return;
    ctx.textAlign = "center";
    ctx.globalAlpha = a * 0.8;
    ctx.fillStyle = "#d6e4ff";
    ctx.font = `italic 400 17px ${options.fonts.display}`;
    ctx.fillText(figure.name, x, y);
    ctx.globalAlpha = a * 0.55;
    ctx.fillStyle = "#9aa3b9";
    ctx.font = `400 12px ${options.fonts.sans}`;
    ctx.fillText(figure.alt, x, y + 17);
  }

  function draw(t: number) {
    const frames = lastT ? Math.min(6, (t - lastT) * 60) : 1;
    lastT = t;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    if (!stars || revealAt < 0) return;
    const moving = !reduce;
    // A frame's timestamp can be a little older than the reveal. Reduced motion
    // draws only on demand, so it skips straight to the end of the fades.
    const since = moving ? Math.max(0, t - revealAt) : 99;

    // The whole sky fades in, or after the intro, the view tilts up into it.
    const fadeIn = revealMode === "fade" ? smooth(since / 1.1) : 1;
    const lookingUp = revealMode === "lookUp" && since < 2.5 + holdBack;
    // Slow to start, so the horizon is still there as the intro clears.
    const tilt = lookingUp ? 1 - ease(clamp01(since / LOOK_UP_TIME)) : 0;
    const starsIn = moving ? smooth((t - starsAt) / 0.8) : 1;

    // Pointer: follow smoothly, and notice when it rests.
    const follow = rate(0.12, frames);
    mx += (tmx - mx) * follow;
    my += (tmy - my) * follow;
    const speed = Math.hypot(tmx - lastX, tmy - lastY);
    lastX = tmx;
    lastY = tmy;
    still += ((speed < 1.5 ? 1 : 0) - still) * rate(speed < 1.5 ? 0.012 : 0.08, frames);
    const touch = lastPointerType === "touch";
    const pointerOn = hasPointer && (!touch || t < touchUntil);
    // Pointing at text is reading, not stargazing: the sky stays as it is.
    refreshQuiet();
    const reading = pointerOn && touchesText({ left: mx, right: mx, top: my, bottom: my }, 6);
    const eyes = moving && pointerOn && !reading;
    const reach = 140 + 150 * still;

    // Where you're looking: scroll lowers your gaze, the mouse turns your head.
    const progress = scrollProgress();
    gaze = moving ? gaze + (progress - gaze) * rate(0.3, frames) : 0;
    const lookTarget =
      moving && hasPointer && !touch ? { az: (mx / W - 0.5) * 3, alt: -(my / H - 0.5) * 2 } : { az: 0, alt: 0 };
    look = {
      az: look.az + (lookTarget.az - look.az) * rate(0.05, frames),
      alt: look.alt + (lookTarget.alt - look.alt) * rate(0.05, frames),
    };
    const alt = ALT_TOP + (altEnd - ALT_TOP) * gaze + (altStart - ALT_TOP) * tilt + look.alt;
    const horizon = horizonMatrix(localSiderealTime(skyTime()));
    const view = viewMatrix(azimuth + look.az, alt, horizon);
    const horizonY = cy + 2 * k * Math.tan((alt * RAD) / 2);
    const dawn = smooth((progress - 0.72) / 0.28);

    // The particles flying to the picked stars head for where they'll be once
    // the view has tilted up, wherever scrolling and the mouse take it.
    if (landings.length) {
      const settledView = tilt ? viewMatrix(azimuth + look.az, alt - (altStart - ALT_TOP) * tilt, horizon) : view;
      picked.forEach((i, j) => {
        const p = project(i, settledView, horizon);
        if (p) pickedAt.set(p, j * 2);
      });
    }

    // The Milky Way first: it fades behind text along with the lines and the dawn.
    const bandIn = revealMode === "lookUp" ? smooth((since - 0.5 - holdBack) / 1.5) : smooth(since / 1.6);
    drawBand(view, horizon, fadeIn * bandIn * (1 - dawn * 0.55));

    for (let i = ripples.length - 1; i >= 0; i--) if (t - ripples[i].t0 > 1.9) ripples.splice(i, 1);

    // Pass 1: where each star is and how bright.
    const [m0, m1, m2, m3, m4, m5, m6, m7, m8] = view;
    const [u0, u1, u2] = [horizon[6], horizon[7], horizon[8]];
    const up = rate(0.06, frames);
    const down = rate(0.014, frames);
    const { xyz, magnitude } = stars;
    for (let i = 0; i < stars.count; i++) {
      const x = xyz[i * 3];
      const y = xyz[i * 3 + 1];
      const z = xyz[i * 3 + 2];
      const height = u0 * x + u1 * y + u2 * z;
      const f = m6 * x + m7 * y + m8 * z;
      if (height < 0 || f < -0.25) {
        projected[i] = 0;
        alpha[i] = 0;
        adapt[i] = 0;
        continue;
      }
      const s = (2 * k) / (1 + f);
      const X = cx + (m0 * x + m1 * y + m2 * z) * s;
      const Y = cy - (m3 * x + m4 * y + m5 * z) * s;
      sx[i] = X;
      sy[i] = Y;
      projected[i] = 1;
      if (X < -12 || X > W + 12 || Y < -12 || Y > H + 12) {
        alpha[i] = 0;
        adapt[i] *= 1 - down;
        continue;
      }

      const m = magnitude[i];
      const base = Math.max(0.05, Math.min(1, 1.05 - (m + 1) * 0.12));
      let target = figureLight[i];
      if (eyes && m > 1.5) {
        const d = Math.hypot(X - mx, Y - my);
        if (d < reach) target = Math.max(target, 1 - smooth(d / reach));
      }
      adapt[i] += (target - adapt[i]) * (reduce ? 1 : target > adapt[i] ? up : down);

      let boost = 0;
      for (const r of ripples) {
        const tt = t - r.t0;
        if (tt < 0) continue;
        const d = Math.hypot(X - r.x, Y - r.y) - 1200 * (1 - Math.exp(-tt / 0.9));
        boost += Math.exp(-(d * d) / 2000) * (1 - tt / 1.9) ** 1.6;
      }

      const altitude = Math.asin(height) / RAD;
      const extinction = smooth(altitude / 16);
      const twinkle = moving
        ? 1 - (0.16 + 0.3 * (1 - smooth(altitude / 40))) * (0.5 + 0.5 * Math.sin(t * twinkleSpeed[i] + twinklePhase[i]))
        : 1;
      let a = base * 0.85 + (Math.min(1, base + 0.6) - base * 0.85) * adapt[i];
      a = Math.min(1, a * twinkle * extinction + boost * 0.8 * extinction);
      if (dawn > 0) a *= 1 - dawn * 0.85 * smooth((Y - H * 0.3) / (H * 0.6));
      // A little give either way, so stars of the same brightness don't come out in step.
      if (lookingUp) a *= smooth((since - holdBack - comesOutAt(m) - (twinklePhase[i] / Math.PI - 1) * 0.15) / 0.6);
      alpha[i] = a * fadeIn * starsIn;
      if (boost > 0.05) alpha[i] = Math.min(1, alpha[i] * (1 + boost * 0.6));
    }
    // A picked star stays dark until its particle lands, then shines as the
    // particle did before it settles to its own brightness. Scrolling while
    // they fly calls it off, and the stars still waiting just come out.
    if (landings.length && Math.abs(window.scrollY - pickedScroll) > CALL_OFF_SCROLL) {
      landings = landings.filter(({ at }) => at < t);
    }
    for (const landing of landings) {
      const ago = t - landing.at;
      const lit = smooth(ago / LANDING_FADE);
      landing.shine = lit * (1 - smooth((ago - SHINE_HOLD) / SHINE_SETTLE));
      if (projected[landing.star]) alpha[landing.star] = Math.max(lit * alpha[landing.star], SHINE * landing.shine);
    }
    if (landings.length && t > landedBy + SHINE_HOLD + SHINE_SETTLE) landings = [];

    // Constellations: near the pointer, and one that draws itself after the sky
    // comes in. Their lines go under the stars and fade behind text; names go on top.
    const settled = since > (revealMode === "lookUp" ? 2.4 : 1.4) && t > landedBy;
    if (settled && !showcaseDone) chooseShowcase(t, view, horizon);
    // Scrolling moves text under it, so it bows out.
    if (showcase && showcase.cut === null && Math.abs(window.scrollY - showcase.scroll0) > 60) showcase.cut = t;
    if (showcase && t > Math.min(showcase.end, (showcase.cut ?? Infinity) + 0.6)) showcase = null;
    figureLight.fill(0);
    const labels: [Figure, Box, number][] = [];
    ctx.strokeStyle = "rgb(178,205,255)";
    ctx.lineWidth = 0.9;
    ctx.lineCap = "round";
    stars.figures.forEach((figure, fi) => {
      let left = Infinity;
      let right = -Infinity;
      let top = Infinity;
      let bottom = -Infinity;
      let visible = true;
      for (const i of figure.stars) {
        if (!projected[i]) {
          visible = false;
          break;
        }
        left = Math.min(left, sx[i]);
        right = Math.max(right, sx[i]);
        top = Math.min(top, sy[i]);
        bottom = Math.max(bottom, sy[i]);
      }
      const huge = right - left > W * 0.8 || bottom - top > H * 0.8;
      const near =
        visible && !huge && settled && pointerOn && !reading &&
        mx > left - 28 && mx < right + 28 && my > top - 28 && my < bottom + 28;
      const hoverRate = reduce ? 1 : near ? rate(0.05, frames) : rate(0.02, frames);
      figureShow[fi] += ((near ? 1 : 0) - figureShow[fi]) * hoverRate;

      let shown = visible ? figureShow[fi] : 0;
      let drawnUpTo = Infinity;
      let label = shown;
      if (showcase?.figure === fi && visible) {
        const fadeOut = Math.min(
          1 - smooth((t - showcase.end + 1.6) / 1.6),
          1 - smooth((t - (showcase.cut ?? Infinity)) / 0.6),
        );
        if (fadeOut > shown) {
          shown = fadeOut;
          drawnUpTo = t - showcase.t0;
          label = Math.max(label, smooth((t - showcase.drawn) / 0.6) * fadeOut);
        }
      }
      if (shown < 0.01) return;
      for (const i of figure.stars) figureLight[i] = Math.max(figureLight[i], shown * 0.7);

      ctx.globalAlpha = shown * 0.45 * (1 - dawn * 0.6);
      ctx.beginPath();
      for (let j = 0; j < figure.lines.length; j += 2) {
        const a = figure.lines[j];
        const b = figure.lines[j + 1];
        const q = drawnUpTo === Infinity ? 1 : ease(clamp01((drawnUpTo - (j / 2) * 0.14) / 0.45));
        if (q <= 0) continue;
        const dx = sx[b] - sx[a];
        const dy = sy[b] - sy[a];
        const d = Math.hypot(dx, dy);
        if (d < 14) continue;
        const gap = 5 / d;
        const from = gap;
        const to = Math.max(from, (1 - gap) * q);
        ctx.moveTo(sx[a] + dx * from, sy[a] + dy * from);
        ctx.lineTo(sx[a] + dx * to, sy[a] + dy * to);
      }
      ctx.stroke();
      if (label > 0.01) labels.push([figure, { left, right, top, bottom }, label * (1 - dawn * 0.6)]);
    });

    // The dawn fades too: text scrolls through its bright line near the end.
    drawHorizon(horizonY, dawn, revealMode === "lookUp" ? 1 : fadeIn * smooth(since / 1.5), 1 + 4 * tilt);
    quietBehindText(QUIET_STRENGTH);

    // Pass 2: draw, one colour at a time.
    for (let c = 0; c < COLOURS.length; c++) {
      ctx.fillStyle = FILL[c];
      for (let j = colourStarts[c]; j < colourStarts[c + 1]; j++) {
        const i = order[j];
        const a = alpha[i];
        if (a < 0.012) continue;
        const z = size[i];
        ctx.globalAlpha = a;
        ctx.fillRect(sx[i] - z / 2, sy[i] - z / 2, z, z);
        // Fainter stars glow too once your eyes adjust to them.
        if (a > 0.55 && magnitude[i] >= GLOW_MAG) {
          const g = z * 3.5;
          ctx.globalAlpha = (a - 0.55) * 1.4;
          ctx.drawImage(sprites[c], sx[i] - g, sy[i] - g, g * 2, g * 2);
        }
      }
    }
    for (const i of bright) {
      const a = alpha[i];
      if (a < 0.02) continue;
      const g = size[i] * (3.2 + (GLOW_MAG - magnitude[i]) * 1.1);
      ctx.globalAlpha = a * Math.min(1, (GLOW_MAG - magnitude[i]) / 2.4 + 0.25) * 0.85;
      ctx.drawImage(sprites[stars.colour[i]], sx[i] - g, sy[i] - g, g * 2, g * 2);
    }
    // Most picked stars are faint, so the shine needs a glow the size of the particle's.
    for (const { star, shine } of landings) {
      if (shine < 0.01 || !projected[star]) continue;
      const g = size[star] + 5.5 * shine;
      ctx.globalAlpha = shine * 0.6;
      ctx.drawImage(sprites[stars.colour[star]], sx[star] - g, sy[star] - g, g * 2, g * 2);
    }

    for (const [figure, box, a] of labels) drawLabel(figure, box, a);

    // Shooting stars.
    if (moving && since > 1 && t > nextShot) {
      spawnShot(t);
      nextShot = t + 40 + Math.random() * 40;
    }
    for (let i = shots.length - 1; i >= 0; i--) {
      const shot = shots[i];
      const tt = t - shot.t0;
      if (tt > shot.life || !moving) {
        shots.splice(i, 1);
        continue;
      }
      const hx = shot.x + shot.vx * tt;
      const hy = shot.y + shot.vy * tt;
      const tx = hx - shot.vx * 0.16;
      const ty = hy - shot.vy * 0.16;
      const trail = ctx.createLinearGradient(tx, ty, hx, hy);
      trail.addColorStop(0, "rgba(255,255,255,0)");
      trail.addColorStop(1, "rgba(255,255,255,0.95)");
      ctx.globalAlpha = Math.sin((Math.PI * tt) / shot.life) * (1 - dawn * 0.5);
      ctx.strokeStyle = trail;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(hx, hy);
      ctx.stroke();
      ctx.drawImage(sprites[1], hx - 7, hy - 7, 14, 14);
    }
    ctx.globalAlpha = 1;
  }

  /** Busy: up to 60 frames a second, even on 120 Hz screens. Idle (only twinkling): about 20. */
  function busy(t: number) {
    return (
      t - lastActive < 2.5 ||
      ripples.length > 0 ||
      shots.length > 0 ||
      showcase !== null ||
      (revealAt >= 0 && t - revealAt < 5)
    );
  }

  function frame(ms: number) {
    raf = 0;
    if (document.hidden) return;
    const t = ms / 1000;
    const since = t - lastT;
    if (since > 0.048 || (since > 0.0155 && busy(t)) || reduce) draw(t);
    if (!reduce && revealAt >= 0) raf = requestAnimationFrame(frame);
  }

  function kick() {
    if (!raf && !document.hidden) raf = requestAnimationFrame(frame);
  }

  // ---- Events --------------------------------------------------------------

  const onPointerMove = (e: PointerEvent) => {
    if (e.pointerType === "touch") return;
    lastPointerType = "mouse";
    tmx = e.clientX;
    tmy = e.clientY;
    if (!hasPointer) {
      mx = lastX = tmx;
      my = lastY = tmy;
      hasPointer = true;
    }
    lastActive = now();
    kick();
  };
  const onPointerDown = (e: PointerEvent) => {
    lastPointerType = e.pointerType;
  };
  const onMouseOut = (e: MouseEvent) => {
    if (!e.relatedTarget) hasPointer = false;
  };
  const onClick = (e: MouseEvent) => {
    if (reduce || revealAt < 0) return;
    const target = e.target as Element | null;
    if (target?.closest("a, button, input, textarea, select, label, summary, [role], article, img, video, #intro")) return;
    if (window.getSelection()?.isCollapsed === false) return;
    const t = now();
    if (lastPointerType === "touch") {
      // No hover on touch: a tap lights up the stars around it for a moment.
      tmx = mx = lastX = e.clientX;
      tmy = my = lastY = e.clientY;
      hasPointer = true;
      still = 0.6;
      touchUntil = t + 2.5;
    }
    ripples.push({ x: e.clientX, y: e.clientY, t0: t });
    if (ripples.length > 6) ripples.shift();
    lastActive = t;
    kick();
  };
  const onScroll = () => {
    lastActive = now();
    kick();
  };
  const onResize = () => {
    if (canvas.clientWidth !== W || canvas.clientHeight !== H) measure();
    else measureScroll();
    kick();
  };
  const onMotionChange = () => {
    reduce = motionQuery.matches;
    kick();
  };

  measure();
  window.addEventListener("pointermove", onPointerMove, { passive: true });
  window.addEventListener("pointerdown", onPointerDown, { passive: true });
  document.addEventListener("mouseout", onMouseOut);
  document.addEventListener("click", onClick);
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onResize);
  document.addEventListener("visibilitychange", kick);
  motionQuery.addEventListener("change", onMotionChange);
  // The page grows as images and fonts load; the gaze is measured against its height.
  const pageSize = new ResizeObserver(() => {
    measureScroll();
    kick();
  });
  pageSize.observe(document.body);

  return {
    setStars,
    reveal,
    pick,
    land,
    positions,
    shoot() {
      if (reduce || revealAt < 0) return;
      spawnShot(now());
      lastActive = now();
      kick();
    },
    destroy() {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("mouseout", onMouseOut);
      document.removeEventListener("click", onClick);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", kick);
      motionQuery.removeEventListener("change", onMotionChange);
      pageSize.disconnect();
    },
  };
}
