import { useEffect, useMemo, useRef, useState } from "react";
import { useChristmasSeason } from "@/hooks/useChristmasSeason";
import { CHRISTMAS_SETTINGS } from "@/lib/christmasSeason";
import santaVideo from "@/assets/videos/christmas-confirmation.mp4.asset.json";

const GREETINGS = [
  "Santa is checking the job orders!",
  "Another productive day. Keep spreading the magic!",
  "Your hard work makes this season brighter!",
  "Ho Ho Ho! Another successful job!",
  "Christmas wishes to all our clients and employees!",
];

export function ChristmasSnowfall() {
  const active = useChristmasSeason();
  const snowflakes = useMemo(
    () => Array.from({ length: 45 }, () => ({
      left: `${Math.random() * 100}%`,
      delay: `${-Math.random() * 12}s`,
      duration: `${9 + Math.random() * 8}s`,
      size: `${2 + Math.random() * 4}px`,
      opacity: `${0.2 + Math.random() * 0.5}`,
    })),
    [],
  );
  if (!active || !CHRISTMAS_SETTINGS.snowfall || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return null;

  return (
    <>
        <div className="christmas-snowfall" aria-hidden="true">
          {snowflakes.map((flake, index) => (
            <i
              key={index}
              className="christmas-snowflake"
              style={{
                left: flake.left,
                animationDelay: flake.delay,
                animationDuration: flake.duration,
                width: flake.size,
                height: flake.size,
                opacity: flake.opacity,
              }}
            />
          ))}
        </div>
    </>
  );
}

export function DashboardChristmasPresentation() {
  const active = useChristmasSeason();
  const greeting = useMemo(() => GREETINGS[Math.floor(Math.random() * GREETINGS.length)], []);
  if (!active) return null;
  return <><ChristmasSnowfall /><p className="seasonal-greeting" aria-label="Seasonal greeting">{greeting}</p></>;
}

export function FlyingSanta({ seasonActive }: { seasonActive: boolean }) {
  const [flying, setFlying] = useState(false);
  const [videoUnavailable, setVideoUnavailable] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (!seasonActive || !CHRISTMAS_SETTINGS.flyingSanta) return;
    const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (motionPreference.matches) return;

    let active = true;
    let timer = 0;
    const schedule = () => {
      const interval = CHRISTMAS_SETTINGS.santaMinimumIntervalMs +
        Math.random() * (CHRISTMAS_SETTINGS.santaMaximumIntervalMs - CHRISTMAS_SETTINGS.santaMinimumIntervalMs);
      timer = window.setTimeout(() => {
        const importantDialogOpen = document.querySelector('[role="dialog"][data-state="open"]');
        const focusedControl = document.activeElement?.closest("form, button, [role='button'], [role='tab'], a, input, textarea, select");
        if (active && !importantDialogOpen && !focusedControl && document.visibilityState === "visible") {
          setVideoUnavailable(false);
          setFlying(true);
          timer = window.setTimeout(schedule, 12_500);
        } else {
          schedule();
        }
      }, interval);
    };

    schedule();
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [seasonActive]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (flying) {
      video.currentTime = 0;
      void video.play().catch(() => setVideoUnavailable(true));
    } else {
      video.pause();
    }
  }, [flying]);

  if (!seasonActive || !CHRISTMAS_SETTINGS.flyingSanta ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches) return null;

  return (
    <div
      className={`christmas-flying-santa${flying ? " is-flying" : ""}`}
      aria-hidden="true"
      onAnimationEnd={() => {
        setFlying(false);
      }}
    >
      <span className="christmas-star-trail">✦ · ✧ · ✦</span>
      {videoUnavailable && <span className="christmas-santa-fallback">🎅</span>}
      <video
        ref={videoRef}
        src={santaVideo.url}
        muted
        playsInline
        preload="none"
        loop
        onError={() => setVideoUnavailable(true)}
        className="christmas-santa-video"
      />
    </div>
  );
}
