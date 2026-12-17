import { useRef } from "react";
import { ArrowUpRight, Building2, Calendar, PenTool, User } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { JobWorkflowTimeline } from "@/features/jobs/details/workspace/JobWorkflowTimeline";
import { gsap, useGSAP, useMotionOK, MOTION_EASE } from "@/lib/motion";
import { formatOmaniRial } from "@/utils/currency";
import type { DashboardJob as Job } from "@/types/jobOrder";

export interface JobQuickDrawerProps {
  job: Job | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onViewFullDetails: (job: Job) => void;
}

/**
 * Option C: Animated right-side quick detail drawer.
 * Preserves board filters and scroll position; displays essential info, live workflow timeline,
 * and a "View Full Details" action to open the full Order Detail tab.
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
        ".drawer-stagger",
        { opacity: 0, y: 10 },
        { opacity: 1, y: 0, duration: 0.24, stagger: 0.045, ease: MOTION_EASE.out, clearProps: "transform,opacity" }
      );
    },
    { scope: bodyRef, dependencies: [open, job?.id] }
  );

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:max-w-md overflow-y-auto border-primary/20">
        {job && (
          <div ref={bodyRef} className="space-y-4 pt-2">
            <SheetHeader className="drawer-stagger space-y-2 text-left">
              <div className="flex items-center justify-between gap-2 pr-6">
                <span className="font-mono text-xs font-semibold text-primary">
                  #{job.jobOrderNumber}
                </span>
                <StatusBadge status={job.status} />
              </div>
              <SheetTitle className="text-lg leading-snug">
                {job.title || "Job Order"}
              </SheetTitle>
              <SheetDescription className="flex items-center gap-1.5 text-xs">
                <User className="h-3.5 w-3.5" />
                <span>{job.customer || "Unknown customer"}</span>
              </SheetDescription>
            </SheetHeader>

            <div className="drawer-stagger rounded-xl border bg-card/80 p-3">
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Workflow progress
              </p>
              <JobWorkflowTimeline job={job} />
            </div>

            <div className="drawer-stagger rounded-xl border bg-muted/40 p-3.5 text-sm space-y-2.5">
              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div>
                  <span className="text-muted-foreground flex items-center gap-1">
                    <Building2 className="h-3 w-3" /> Branch
                  </span>
                  <span className="font-medium">{job.branch || "Head Office"}</span>
                </div>
                <div>
                  <span className="text-muted-foreground flex items-center gap-1">
                    <PenTool className="h-3 w-3" /> Designer
                  </span>
                  <span className="font-medium">{job.designer || "Unassigned"}</span>
                </div>
                {job.dueDate && (
                  <div>
                    <span className="text-muted-foreground flex items-center gap-1">
                      <Calendar className="h-3 w-3" /> Due date
                    </span>
                    <span className="font-medium">{job.dueDate}</span>
                  </div>
                )}
                <div>
                  <span className="text-muted-foreground">Total value</span>
                  <span className="block font-mono font-medium">
                    {formatOmaniRial(Number(job.totalValue) || 0)}
                  </span>
                </div>
              </div>

              {job.jobOrderDetails && (
                <div className="border-t pt-2.5">
                  <span className="text-[11px] font-medium text-muted-foreground">Job brief</span>
                  <p className="mt-1 text-xs text-foreground/90 whitespace-pre-wrap line-clamp-5">
                    {job.jobOrderDetails}
                  </p>
                </div>
              )}
            </div>

            <div className="drawer-stagger flex items-center gap-2 pt-1">
              <Button
                className="shimmer-sweep w-full gap-1.5"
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
