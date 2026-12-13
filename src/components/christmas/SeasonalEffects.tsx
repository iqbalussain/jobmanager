import { useEffect, useMemo, useRef, useState } from "react";
import { useChristmasSeason } from "@/hooks/useChristmasSeason";
import { CHRISTMAS_SETTINGS } from "@/lib/christmasSeason";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import santaVideo from "@/assets/videos/christmas-confirmation.mp4.asset.json";

const GREETINGS = [
  "Santa is checking the job orders!",
  "Another productive day. Keep spreading the magic!",
  "Your hard work makes this season brighter!",
  "Ho Ho Ho! Another successful job!",
  "Christmas wishes to all our clients and employees!",
];

type Snowflake = {
  left: string;
  delay: string;
  duration: string;
  size: string;
  opacity: string;
};

function makeSnowflakes(count: number): Snowflake[] {
  return Array.from({ length: count }, () => ({
    left: `${Math.random() * 100}%`,
    delay: `${-Math.random() * 16}s`,
    duration: `${12 + Math.random() * 14}s`,
    size: `${2 + Math.random() * 3}px`,
    opacity: `${0.22 + Math.random() * 0.48}`,
  }));
}

export function ChristmasSnowfall() {
  const active = useChristmasSeason();
  const layers = useMemo(() => ({
    far: makeSnowflakes(34),
    middle: makeSnowflakes(26),
    near: makeSnowflakes(16),
  }), []);

  if (!active || !CHRISTMAS_SETTINGS.snowfall ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches) return null;

  return (
    <div className="christmas-snowfall" aria-hidden="true">
      {(["far", "middle", "near"] as const).map((depth) => (
        <div className={`christmas-snow-layer christmas-snow-layer-${depth}`} key={depth}>
          {layers[depth].map((flake, index) => (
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
      ))}
    </div>
  );
}

export function DashboardChristmasPresentation() {
  const active = useChristmasSeason();
  const greeting = useMemo(() => GREETINGS[Math.floor(Math.random() * GREETINGS.length)], []);
  const [playerOpen, setPlayerOpen] = useState(false);

  if (!active) return null;

  return (
    <>
      <ChristmasSnowfall />
      <div className="seasonal-greeting-wrap">
        <p className="seasonal-greeting" aria-label="Seasonal greeting">{greeting}</p>
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="christmas-play-trigger"
          onClick={() => setPlayerOpen(true)}
        >
          <span aria-hidden="true">▶</span>
          Play Christmas greeting
        </Button>
      </div>
      <Dialog open={playerOpen} onOpenChange={setPlayerOpen}>
        <DialogContent className="christmas-player-dialog w-[calc(100%-2rem)] max-w-2xl overflow-hidden border-amber-300/40 bg-[#101c35] p-0 text-white">
          <DialogHeader className="px-5 pt-5 text-left">
            <DialogTitle className="text-xl text-white">A little Christmas magic</DialogTitle>
            <DialogDescription className="text-slate-300">
              A seasonal greeting from the JobFlow team.
            </DialogDescription>
          </DialogHeader>
          <video
            className="christmas-player-video"
            src={santaVideo.url}
            controls
            playsInline
            preload="metadata"
            autoPlay
            onEnded={() => setPlayerOpen(false)}
          />
        </DialogContent>
      </Dialog>
    </>
  );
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
    const hasBlockingDialog = () =>
      Array.from(document.querySelectorAll<HTMLElement>('[role="dialog"]'))
        .some((dialog) => dialog.getAttribute("data-state") !== "closed");

    const anotherVideoIsPlaying = () =>
      Array.from(document.querySelectorAll("video"))
        .some((video) => video !== videoRef.current && !video.paused && !video.ended);

    const pauseForOverlay = () => {
      if (document.visibilityState !== "visible" || hasBlockingDialog() || anotherVideoIsPlaying()) {
        setFlying(false);
      }
    };

    const observer = new MutationObserver(pauseForOverlay);
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["role", "data-state"],
    });
    document.addEventListener("visibilitychange", pauseForOverlay);
    document.addEventListener("play", pauseForOverlay, true);

    const schedule = () => {
      const interval = CHRISTMAS_SETTINGS.santaMinimumIntervalMs +
        Math.random() * (CHRISTMAS_SETTINGS.santaMaximumIntervalMs - CHRISTMAS_SETTINGS.santaMinimumIntervalMs);
      timer = window.setTimeout(() => {
        const focusedControl = document.activeElement?.closest("form, button, [role='button'], [role='tab'], a, input, textarea, select");
        if (active && !hasBlockingDialog() && !anotherVideoIsPlaying() && !focusedControl && document.visibilityState === "visible") {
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
      observer.disconnect();
      document.removeEventListener("visibilitychange", pauseForOverlay);
      document.removeEventListener("play", pauseForOverlay, true);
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
      onAnimationEnd={() => setFlying(false)}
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
