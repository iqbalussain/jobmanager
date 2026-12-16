import { useEffect, useRef } from "react";
import { useMotionOK } from "@/lib/motion";

export interface TransparentVideoOverlayProps {
  /** Primary WebM (VP9 with alpha) or MP4 source. */
  src: string;
  /** Optional fallback source (e.g. HEVC/MP4). */
  fallbackSrc?: string;
  className?: string;
  /** Pause playback when false (e.g. inactive tab). */
  active?: boolean;
}

/**
 * Non-blocking (`pointer-events-none`) muted looping video overlay.
 * Automatically pauses under `prefers-reduced-motion: reduce` or when the document is hidden.
 */
export function TransparentVideoOverlay({
  src,
  fallbackSrc,
  className = "",
  active = true,
}: TransparentVideoOverlayProps) {
  const motionOk = useMotionOK();
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;

    const syncPlayback = () => {
      if (!motionOk.current || !active || document.hidden) {
        el.pause();
      } else {
        el.play().catch(() => {
          // Ignore autoplay restrictions
        });
      }
    };

    syncPlayback();
    document.addEventListener("visibilitychange", syncPlayback);
    return () => document.removeEventListener("visibilitychange", syncPlayback);
  }, [active, motionOk]);

  if (!motionOk.current) {
    return null;
  }

  return (
    <video
      ref={videoRef}
      autoPlay
      loop
      muted
      playsInline
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
    >
      <source src={src} type="video/webm" />
      {fallbackSrc && <source src={fallbackSrc} type="video/mp4" />}
    </video>
  );
}
