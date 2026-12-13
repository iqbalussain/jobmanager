import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useChristmasSeason } from "@/hooks/useChristmasSeason";
import { CHRISTMAS_SETTINGS } from "@/lib/christmasSeason";
import { JobFlowMark } from "@/components/brand/JobFlowMark";
import { Button } from "@/components/ui/button";

const INTRO_KEY = "jobflow-christmas-intro-seen-2026";

export function ChristmasIntro() {
  const seasonActive = useChristmasSeason();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!seasonActive || !CHRISTMAS_SETTINGS.enabled) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    try {
      if (window.sessionStorage.getItem(INTRO_KEY) === "1") return;
      window.sessionStorage.setItem(INTRO_KEY, "1");
    } catch {
      // If storage is unavailable, the intro still works for this visit.
    }
    setVisible(true);
  }, [seasonActive]);

  useEffect(() => {
    if (!visible) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const timer = window.setTimeout(() => setVisible(false), 9500);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.clearTimeout(timer);
    };
  }, [visible]);

  if (!visible || typeof document === "undefined") return null;

  return createPortal(
    <section className="jobflow-christmas-intro" role="dialog" aria-modal="true" aria-labelledby="christmas-intro-title">
      <div className="christmas-intro-stars" aria-hidden="true" />
      <div className="christmas-intro-moon" aria-hidden="true" />
      <div className="christmas-intro-snowline" aria-hidden="true" />
      <div className="christmas-intro-flight" aria-hidden="true">
        <span className="christmas-intro-reindeer">🦌　🦌　🦌</span>
        <span className="christmas-intro-sleigh">🎅🛷</span>
      </div>
      <div className="christmas-intro-content">
        <div className="christmas-intro-mark"><JobFlowMark className="h-14 w-14" /></div>
        <p className="christmas-intro-eyebrow">A season of gratitude & new beginnings</p>
        <h1 id="christmas-intro-title">Merry Christmas!</h1>
        <p className="christmas-intro-subtitle">Wishing you bright ideas, smooth workflows and a successful year ahead.</p>
        <Button onClick={() => setVisible(false)} className="christmas-intro-skip" variant="outline">
          Skip intro <span aria-hidden="true">→</span>
        </Button>
      </div>
      <span className="christmas-intro-footer">JOBFLOW · MADE FOR THE WORK THAT MATTERS</span>
    </section>,
    document.body,
  );
}
