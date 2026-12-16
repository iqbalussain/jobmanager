import { useEffect, useRef, type RefObject } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";

// Register plugins once for the whole app.
gsap.registerPlugin(useGSAP);

export { gsap, useGSAP };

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
  useGSAP(() => {
    const el = ref.current;
    if (!el) return;
    el.textContent = format(value);
  }, { dependencies: [value] });
}

