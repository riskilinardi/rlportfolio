"use client";

import { useEffect, useRef } from "react";
import { introStore } from "@/lib/intro";
import { offerStars, onShootingStar } from "@/lib/sky";
import { createSky } from "./engine";
import { loadStars } from "./sky-data";

/*
 * The real night sky over Singapore, at this moment, behind the page. The
 * stars load after the page does (under 40 KB compressed); until the intro
 * hands over, nothing is drawn.
 *
 * ?sky=2026-12-21T22:00+08:00 shows the sky at another time, for screenshots.
 *
 * No CSS filter: blur() here or on anything this big. Safari (and so every
 * browser on iOS) blurs on the CPU, and the old background glow froze phones
 * on load because of it. Glows are plain gradients or drawn on the canvas.
 */
export function NightSky({ afterIntro = false }: { afterIntro?: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const pinned = Date.parse(new URLSearchParams(window.location.search).get("sky") ?? "");
    const css = getComputedStyle(document.documentElement);
    const sky = createSky(canvas, {
      pinnedTime: Number.isNaN(pinned) ? null : pinned,
      fonts: {
        display: css.getPropertyValue("--font-fraunces").trim() || "serif",
        sans: css.getPropertyValue("--font-geist-sans").trim() || "sans-serif",
      },
    });

    let cancelled = false;
    const small = window.innerWidth < 700;
    const load = () =>
      loadStars("/sky.json", { maxMagnitude: small ? 5.2 : 6, dust: small ? 900 : 2200 })
        .then((stars) => {
          if (!cancelled) sky.setStars(stars);
        })
        .catch(() => {
          // No stars, then: the page is fine without them.
        });
    // After the page's own work, so the stars never hold anything up.
    const idle = window.requestIdleCallback?.(load, { timeout: 1500 }) ?? window.setTimeout(load, 200);

    let unsubscribe = () => {};
    if (afterIntro) {
      const sync = () => {
        const { phase } = introStore.get();
        if (phase === "handoff") sky.reveal("lookUp");
        else if (phase === "done") sky.reveal("fade");
      };
      sync();
      unsubscribe = introStore.subscribe(sync);
    } else {
      sky.reveal("fade");
    }
    const stopShooting = onShootingStar(() => sky.shoot());
    const withdraw = offerStars(sky);

    return () => {
      cancelled = true;
      if (window.cancelIdleCallback) window.cancelIdleCallback(idle);
      else window.clearTimeout(idle);
      unsubscribe();
      stopShooting();
      withdraw();
      sky.destroy();
    };
  }, [afterIntro]);

  return (
    <div aria-hidden="true" className="fixed inset-0 -z-10 pointer-events-none">
      {/* Deep blue at the top, a little violet low down. */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 80% 55% at 25% 0%, rgba(40, 62, 150, 0.2), transparent 70%), radial-gradient(ellipse 60% 45% at 95% 100%, rgba(72, 52, 150, 0.12), transparent 70%)",
        }}
      />
      {/* The large viewport height, so a phone's toolbar sliding away doesn't resize it. */}
      <canvas ref={canvasRef} className="absolute left-0 top-0 w-full h-lvh" />
    </div>
  );
}
