import { useRef } from "react";
import { ArrowUpRight, Calendar, User } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { gsap, useGSAP, useMotionOK, MOTION_EASE } from "@/lib/motion";
import type { DashboardJob as Job } from "@/types/jobOrder";

export interface JobQuickDrawerProps {
  job: Job | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onViewFullDetails: (job: Job) => void;
}

/**
 * Option C: Animated right-side quick detail drawer.
 * Preserves board filters and scroll position; "View Full Details" opens the full Order Detail tab.
 */
export function JobQuickDrawer({
  job,
  open,
  onOpenChange,
  onViewFullDetails,
}: JobQuickDrawerProps) {
  const bodyRef = useRef<HTMLDivElement>(null);
  const motionOk = useMotionOK();

  useGSAP(
    () => {
      if (!motionOk.current || !open || !bodyRef.current) return;
      gsap.fromTo(
        bodyRef.current,
        { opacity: 0, x: 12 },
        { opacity: 1, x: 0, duration: 0.22, ease: MOTION_EASE.out }
      );
    },
    { scope: bodyRef, dependencies: [open, job?.id] }
  );

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:max-w-md overflow-y-auto">
        {job && (
          <div ref={bodyRef} className="space-y-5 pt-2">
            <SheetHeader className="space-y-2 text-left">
              <div className="flex items-center justify-between gap-2 pr-6">
                <span className="font-mono text-xs font-semibold text-primary">
                  #{job.jobOrderNumber}
                </span>
                <StatusBadge status={job.status} />
              </div>
              <SheetTitle className="text-lg leading-snug">
                {job.jobTitle || "Job Order"}
              </SheetTitle>
              <SheetDescription className="flex items-center gap-1.5 text-xs">
                <User className="h-3.5 w-3.5" />
                <span>{job.customerName || "Unknown customer"}</span>
              </SheetDescription>
            </SheetHeader>

            <div className="rounded-xl border bg-muted/40 p-3.5 text-sm space-y-2">
              {job.dueDate && (
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5" /> Due date
                  </span>
                  <span className="font-medium">{job.dueDate}</span>
                </div>
              )}
              {job.description && (
                <p className="text-xs text-muted-foreground line-clamp-4">
                  {job.description}
                </p>
              )}
            </div>

            <div className="flex items-center gap-2 pt-2">
              <Button
                className="w-full gap-1.5"
                onClick={() => {
                  onOpenChange(false);
                  onViewFullDetails(job);
                }}
              >
                View Full Details
                <ArrowUpRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
