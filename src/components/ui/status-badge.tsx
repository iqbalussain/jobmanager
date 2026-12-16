import { useRef } from "react";
import { cn } from "@/lib/utils";
import { STATUS_META } from "@/lib/status";
import { gsap, useGSAP, useMotionOK, MOTION_EASE } from "@/lib/motion";
import type { JobStatus } from "@/types/jobOrder";

const ACTIVE_STATUSES = new Set(["pending", "designing", "in-progress", "out", "foc_sample"]);

/** Restrained status indicator: pulses dot on active/pending statuses and animates on status change. */
export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const meta = STATUS_META[status as JobStatus];
  const badgeRef = useRef<HTMLSpanElement>(null);
  const prevStatusRef = useRef(status);
  const motionOk = useMotionOK();
  const isActive = ACTIVE_STATUSES.has(status);

  useGSAP(
    () => {
      if (prevStatusRef.current === status) return;
      prevStatusRef.current = status;
      if (!motionOk.current || !badgeRef.current) return;
      const primary = getComputedStyle(badgeRef.current).getPropertyValue("--primary").trim().match(/^(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?%)\s+(\d+(?:\.\d+)?%)$/);
      const fromVars: gsap.TweenVars = primary
        ? { scale: 0.92, boxShadow: `0 0 0 4px hsla(${primary[1]}, ${primary[2]}, ${primary[3]}, 0.35)` }
        : { scale: 0.92 };
      const toVars: gsap.TweenVars = primary
        ? { scale: 1, boxShadow: `0 0 0 0px hsla(${primary[1]}, ${primary[2]}, ${primary[3]}, 0)`, duration: 0.45, ease: MOTION_EASE.spring, clearProps: "transform,boxShadow" }
        : { scale: 1, duration: 0.45, ease: MOTION_EASE.spring, clearProps: "transform" };
      gsap.fromTo(badgeRef.current, fromVars, toVars);
    },
    { scope: badgeRef, dependencies: [status] }
  );

  return (
    <span
      ref={badgeRef}
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border px-2 py-0.5 text-xs font-medium text-foreground transition-colors",
        isActive ? "border-primary/35 bg-primary/10" : "border-border bg-muted/50",
        className
      )}
    >
      <span className="relative flex h-2 w-2 shrink-0 items-center justify-center">
        {isActive && (
          <span
            aria-hidden
            className={cn(
              "absolute inline-flex h-full w-full rounded-full opacity-75 motion-safe:animate-ping",
              meta?.dot ?? "bg-primary"
            )}
          />
        )}
        <span aria-hidden className={cn("relative h-1.5 w-1.5 rounded-full", meta?.dot ?? "bg-slate-400")} />
      </span>
      {meta?.label ?? status}
    </span>
  );
}
