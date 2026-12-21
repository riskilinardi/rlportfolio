/** A four-pointed star, centred in a 24 by 24 box: the section rail's and About's. */
export const SPARKLE = "M12 1.5 13.6 10.4 22.5 12 13.6 13.6 12 22.5 10.4 13.6 1.5 12 10.4 10.4Z";

const SHOOT_EVENT = "sky:shoot";

/** Sends a shooting star across the sky, if there is one on the page. */
export function shootingStar() {
  window.dispatchEvent(new Event(SHOOT_EVENT));
}

export function onShootingStar(listener: () => void) {
  window.addEventListener(SHOOT_EVENT, listener);
  return () => window.removeEventListener(SHOOT_EVENT, listener);
}

/** At the end of the intro, some of the headline's particles fly on to the brightest stars. */
export interface StarTargets {
  /**
   * Up to `count` of the brightest stars clear of text and higher on screen
   * than `above`, at the places they'll be once the view has tilted up after
   * the intro.
   */
  pick(count: number, above: number): { x: number; y: number }[];
  /** Keeps each picked star dark until its particle lands, `delays[i]` seconds from now. */
  land(delays: number[]): void;
  /** Where the picked stars will be once the view has tilted up, as it is now: x then y. */
  positions(): Float32Array;
}

/**
 * Scrolling this far (px) while they fly calls it off: the particles fade
 * away and the stars come out as usual.
 */
export const CALL_OFF_SCROLL = 140;

let targets: StarTargets | null = null;

/** The night sky offers its stars while it's on the page. */
export function offerStars(next: StarTargets) {
  targets = next;
  return () => {
    if (targets === next) targets = null;
  };
}

/** The night sky, if it's on the page. Until its stars load, it picks none. */
export const starTargets = () => targets;
