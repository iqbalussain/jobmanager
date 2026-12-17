import { useRef } from "react";
import { X, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SmartLottie } from "@/components/motion/SmartLottie";
import { triggerElementSparkle } from "@/components/motion/SparkleBurstLayer";
import { gsap, useGSAP, useMotionOK, MOTION_EASE } from "@/lib/motion";
import newJobAlertLottie from "@/assets/lottie/new-job-alert.json";

export interface NewJobNotificationPopupProps {
  jobId: string;
  jobOrderNumber: string;
  customerName: string;
  summary?: string;
  /** Optional custom transparent .lottie/.json URL; defaults to bundled transparent vector Lottie. */
  lottieSrc?: string;
  onOpen: (jobId: string) => void;
  onDismiss: () => void;
}

/**
 * Floating new-job notification popup with transparent dotLottie support.
 * Container is `pointer-events-none`; only the card itself is `pointer-events-auto`.
 */
export function NewJobNotificationPopup({
  jobId,
  jobOrderNumber,
  customerName,
  summary,
  lottieSrc,
  onOpen,
  onDismiss,
}: NewJobNotificationPopupProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const motionOk = useMotionOK();

  useGSAP(
    () => {
      if (!motionOk.current || !cardRef.current) return;
      gsap.fromTo(
        cardRef.current,
        { opacity: 0, y: 18, scale: 0.96 },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: 0.32,
          ease: MOTION_EASE.spring,
          onComplete: () => triggerElementSparkle(cardRef.current, "brand", 14),
        }
      );
    },
    { scope: cardRef, dependencies: [jobId] }
  );

  const handleDismiss = () => {
    if (!motionOk.current || !cardRef.current) {
      onDismiss();
      return;
    }
    gsap.to(cardRef.current, {
      opacity: 0,
      y: 10,
      duration: 0.18,
      ease: MOTION_EASE.out,
      onComplete: onDismiss,
    });
  };

  return (
    <div className="pointer-events-none fixed bottom-5 right-5 z-40 flex max-w-sm flex-col gap-2">
      <div
        ref={cardRef}
        role="status"
        aria-live="polite"
        className="pointer-events-auto flex items-start gap-3 rounded-2xl border border-primary/30 bg-card/95 p-3.5 shadow-lg backdrop-blur-md"
      >
        <SmartLottie
          src={lottieSrc}
          data={lottieSrc ? undefined : newJobAlertLottie}
          loop={false}
          className="h-11 w-11 shrink-0 bg-transparent"
          ariaLabel="New job order"
        />
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-primary">
              New Job #{jobOrderNumber}
            </span>
            <button
              type="button"
              onClick={handleDismiss}
              aria-label="Dismiss notification"
              className="rounded-md p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <p className="truncate text-sm font-medium text-foreground">{customerName}</p>
          {summary && (
            <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{summary}</p>
          )}
          <div className="mt-2.5 flex items-center gap-2">
            <Button
              size="sm"
              variant="default"
              className="h-7 gap-1 px-2.5 text-xs"
              onClick={() => onOpen(jobId)}
            >
              Open Job
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="h-7 px-2 text-xs"
              onClick={handleDismiss}
            >
              Dismiss
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
