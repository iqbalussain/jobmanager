import { useEffect, useRef, useState, type RefObject } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { MotionPathPlugin } from "gsap/MotionPathPlugin";
import { useGSAP } from "@gsap/react";

// Register plugins once for the whole app.
gsap.registerPlugin(useGSAP, ScrollTrigger, MotionPathPlugin);

export { gsap, ScrollTrigger, MotionPathPlugin, useGSAP };

export const MOTION_EASE = {
  /** Crisp B2B decelerating curve for panel/card entrances */
  out: "power3.out",
  /** Subtle spring for micro-interactions */
  spring: "back.out(1.2)",
} as const;

/**
 * Returns a ref that is true while the user allows motion.
 * Detection goes through gsap.matchMedia so every animation can simply check `ok.current`.
 */
export function useMotionOK() {
  const ok = useRef(typeof window === "undefined" || !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
  useEffect(() => {
    const mm = gsap.matchMedia();
    mm.add({ ok: "(prefers-reduced-motion: no-preference)" }, (ctx) => {
      ok.current = Boolean(ctx.conditions?.ok);
      return () => { ok.current = false; };
    });
    return () => mm.revert();
  }, []);
  return ok;
}

/** Counts a number up inside `ref` on mount and whenever `value` changes. Static under reduced motion. */
export function useCountUp(ref: RefObject<HTMLElement>, value: number, format: (n: number) => string) {
  const ok = useMotionOK();
  useGSAP(() => {
    const el = ref.current;
    if (!el) return;
    if (!ok.current) { el.textContent = format(value); return; }
    const state = { v: 0 };
    gsap.to(state, { v: value, duration: 0.9, ease: "power2.out", onUpdate: () => { el.textContent = format(state.v); } });
  }, { dependencies: [value] });
}

/** Tracks whether the browser tab is currently visible so animations pause offscreen. */
export function useDocumentVisible(): boolean {
  const [visible, setVisible] = useState(
    () => typeof document === "undefined" || !document.hidden
  );

  useEffect(() => {
    const onVisibility = () => setVisible(!document.hidden);
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  return visible;
}

/** Heuristic for low-power/mobile devices so heavy particle counts scale down cleanly. */
export function useLowPowerDevice(): boolean {
  const [lowPower, setLowPower] = useState(() => {
    if (typeof window === "undefined") return false;
    const narrow = window.innerWidth < 768;
    const cores = typeof navigator !== "undefined" ? navigator.hardwareConcurrency ?? 4 : 4;
    return narrow || cores <= 4;
  });

  useEffect(() => {
    const onResize = () => {
      const narrow = window.innerWidth < 768;
      const cores = typeof navigator !== "undefined" ? navigator.hardwareConcurrency ?? 4 : 4;
      setLowPower(narrow || cores <= 4);
    };
    window.addEventListener("resize", onResize, { passive: true });
    return () => window.removeEventListener("resize", onResize);
  }, []);

  return lowPower;
}

/** Staggered fade + rise for the direct children of a container. Re-runs when `key` changes (tab switch). */
export function useEnterStagger(scope: RefObject<HTMLElement>, selector: string, key: unknown) {
  const ok = useMotionOK();
  useGSAP(() => {
    if (!ok.current) return;
    gsap.from(selector, { opacity: 0, y: 14, duration: 0.42, ease: "power3.out", stagger: 0.06, clearProps: "opacity,transform" });
  }, { scope, dependencies: [key] });
}
