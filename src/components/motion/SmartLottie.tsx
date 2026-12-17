import { useEffect, useMemo, useRef } from "react";
import { DotLottieReact, type DotLottie } from "@lottiefiles/dotlottie-react";
import { useMotionOK } from "@/lib/motion";

export interface SmartLottieProps {
  /** Path or URL to a .lottie or .json Lottie animation. */
  src?: string;
  /** Inline Lottie JSON object or string (zero network requests, offline-safe). */
  data?: Record<string, unknown> | string;
  className?: string;
  loop?: boolean;
  autoplay?: boolean;
  /** Pause playback when false (e.g. inactive tab). */
  active?: boolean;
  ariaLabel?: string;
}

/**
 * Reduced-motion and tab-visibility-aware dotLottie wrapper.
 * Supports transparent `.lottie` URLs and bundled Lottie JSON objects with zero solid background.
 */
export function SmartLottie({
  src,
  data,
  className,
  loop = true,
  autoplay = true,
  active = true,
  ariaLabel,
}: SmartLottieProps) {
  const motionOk = useMotionOK();
  const dotLottieRef = useRef<DotLottie | null>(null);

  const serializedData = useMemo(() => {
    if (!data) return undefined;
    return typeof data === "string" ? data : JSON.stringify(data);
  }, [data]);

  useEffect(() => {
    const instance = dotLottieRef.current;
    if (!instance) return;

    if (!motionOk.current || !active || document.hidden) {
      instance.pause();
    } else if (autoplay) {
      instance.play();
    }
  }, [active, autoplay, motionOk]);

  useEffect(() => {
    const onVisibility = () => {
      const instance = dotLottieRef.current;
      if (!instance) return;
      if (document.hidden || !active || !motionOk.current) {
        instance.pause();
      } else if (autoplay) {
        instance.play();
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [active, autoplay, motionOk]);

  if (!motionOk.current || (!src && !serializedData)) {
    return null;
  }

  return (
    <div className={className} aria-label={ariaLabel} role={ariaLabel ? "img" : undefined}>
      <DotLottieReact
        src={src}
        data={serializedData}
        backgroundColor="transparent"
        loop={loop}
        autoplay={autoplay && active}
        dotLottieRefCallback={(ref) => {
          dotLottieRef.current = ref;
        }}
      />
    </div>
  );
}
