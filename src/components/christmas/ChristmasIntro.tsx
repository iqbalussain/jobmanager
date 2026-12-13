import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useChristmasSeason } from "@/hooks/useChristmasSeason";
import { CHRISTMAS_SETTINGS } from "@/lib/christmasSeason";
import { JobFlowMark } from "@/components/brand/JobFlowMark";
import { Button } from "@/components/ui/button";

const INTRO_KEY = "jobflow-christmas-intro-seen-2026-v2";

export function ChristmasIntro() {
  const seasonActive = useChristmasSeason();
  const [visible, setVisible] = useState(false);
  const skipButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!seasonActive || !CHRISTMAS_SETTINGS.enabled) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    // The app can show its daily welcome or another workflow dialog on startup.
    // Wait until those dialogs close instead of stacking two modal experiences.
    const tryShowIntro = () => {
      const anotherDialogOpen = Array.from(document.querySelectorAll<HTMLElement>('[role="dialog"]'))
        .some((dialog) => dialog.getAttribute("data-state") !== "closed");
      if (anotherDialogOpen) return;

      try {
        if (window.sessionStorage.getItem(INTRO_KEY) === "1") {
          observer.disconnect();
          return;
        }
        window.sessionStorage.setItem(INTRO_KEY, "1");
      } catch {
        // If storage is unavailable, show the intro once for this mount.
      }

      observer.disconnect();
      setVisible(true);
    };

    const observer = new MutationObserver(tryShowIntro);
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["role", "data-state"],
    });
    const initialCheck = window.setTimeout(tryShowIntro, 300);

    return () => {
      observer.disconnect();
      window.clearTimeout(initialCheck);
    };
  }, [seasonActive]);

  useEffect(() => {
    if (!visible) return;
    const previousOverflow = document.body.style.overflow;
    const previouslyFocused = document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setVisible(false);
      } else if (event.key === "Tab") {
        // The Skip Intro control is the only interactive element in this scene.
        event.preventDefault();
        skipButtonRef.current?.focus();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    const focusTimer = window.setTimeout(() => skipButtonRef.current?.focus(), 0);
    const closeTimer = window.setTimeout(() => setVisible(false), 9500);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
      window.clearTimeout(focusTimer);
      window.clearTimeout(closeTimer);
      previouslyFocused?.focus({ preventScroll: true });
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
        <Button ref={skipButtonRef} onClick={() => setVisible(false)} className="christmas-intro-skip" variant="outline">
          Skip intro <span aria-hidden="true">→</span>
        </Button>
      </div>
      <span className="christmas-intro-footer">JOBFLOW · MADE FOR THE WORK THAT MATTERS</span>
    </section>,
    document.body,
  );
}
