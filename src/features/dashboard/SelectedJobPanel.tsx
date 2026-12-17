import { useRef, useState } from "react";
import type { Job } from "@/pages/Index";
import { StatusBadge } from "@/components/ui/status-badge";
import { Button } from "@/components/ui/button";
import { SelectedJobApproval } from "@/features/dashboard/SelectedJobApproval";
import { gsap, useGSAP, useMotionOK, MOTION_EASE } from "@/lib/motion";
import { triggerElementSparkle } from "@/components/motion/SparkleBurstLayer";
import { useSeasonalOverlayEnabled } from "@/components/motion/SeasonalOverlayLayer";
import { SelectedJobRibbonBow } from "@/components/motion/WinterDecorations";
import { ArrowRight, Building2, CalendarDays, Clock, Flag, Layers, PenTool, User } from "lucide-react";

function fmtDate(value?: string) {
  if (!value) return "—";
  const d = new Date(value.length <= 10 ? `${value}T12:00:00` : value);
  return Number.isNaN(d.getTime()) ? "—" : d.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

interface SelectedJobPanelProps {
  job: Job | null;
  pendingJobs?: Job[];
  onOpen: (job: Job) => void;
  onSelectJob?: (job: Job) => void;
  onApprove?: (jobId: string) => void;
  onReject?: (jobId: string) => void;
  className?: string;
}

export function SelectedJobPanel({ job, onOpen, onApprove, onReject, className = "" }: SelectedJobPanelProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const [seasonalEnabled] = useSeasonalOverlayEnabled();
  const motionOk = useMotionOK();

  useGSAP(
    () => {
      if (!motionOk.current || !panelRef.current || !job?.id) return;
      gsap.fromTo(
        panelRef.current,
        { opacity: 0, y: 8 },
        { opacity: 1, y: 0, duration: 0.24, ease: MOTION_EASE.out }
      );
    },
    { scope: panelRef, dependencies: [job?.id] }
  );

  return (
    <section aria-label="Selected job" className={`relative min-w-0 rounded-lg border bg-card p-3 shadow-card transition-colors hover:border-primary/30 ${className}`}>
      {seasonalEnabled && <SelectedJobRibbonBow />}
      <h2 className="mb-3 flex items-center gap-2 text-[13px] font-semibold"><Layers className="h-4 w-4 text-primary" />Selected job</h2>
      {!job ? <p className="py-10 text-center text-sm text-muted-foreground">No job selected</p> : <div ref={panelRef}>
        <div className="flex flex-wrap items-center gap-2"><h3 className="text-lg font-semibold">{job.jobOrderNumber}</h3><StatusBadge status={job.status} /></div>
        <p className="mt-1 break-words text-xs text-muted-foreground">{job.customer} · {job.branch || "—"}</p>
        <dl className="my-3 grid grid-cols-3 gap-x-2 gap-y-3 border-y py-3 text-xs">
          {[
            { label: "Salesman", value: job.salesman || "Unassigned", icon: User },
            { label: "Designer", value: job.designer || "Unassigned", icon: PenTool },
            { label: "Branch", value: job.branch || "—", icon: Building2 },
            { label: "Deadline", value: fmtDate(job.dueDate), icon: CalendarDays },
            { label: "Est. hours", value: job.estimatedHours ?? "—", icon: Clock },
            { label: "Priority", value: job.priority || "Normal", icon: Flag },
          ].map(({ label, value, icon: Icon }) => <div key={label} className="min-w-0"><dt className="flex items-center gap-1 text-[10px] text-muted-foreground"><Icon className="h-3 w-3 shrink-0" />{label}</dt><dd className="mt-0.5 break-words font-medium capitalize">{value}</dd></div>)}
        </dl>
        <h4 className="text-xs font-medium text-muted-foreground">Job description</h4>
        <JobDescription key={job.id} text={`${job.title ?? ""}${job.jobOrderDetails ? ` — ${job.jobOrderDetails}` : ""}`} />
        <p className="mt-3 text-[10px] text-muted-foreground">Created on <span className="block text-xs font-medium text-foreground">{fmtDate(job.createdAt)}</span></p>
        {job.approval_status === "pending_approval" && <div className="mt-3">{onApprove && onReject ? <div className="grid grid-cols-2 gap-2"><Button size="sm" onClick={(e) => { triggerElementSparkle(e.currentTarget, "success", 18); onApprove(job.id); }}>Approve</Button><Button size="sm" variant="outline" onClick={() => onReject(job.id)}>Reject</Button></div> : <SelectedJobApproval key={job.id} jobId={job.id} />}</div>}
        <Button variant="outline" size="sm" className="mt-3 w-full gap-2" onClick={() => onOpen(job)}>View full details<ArrowRight className="h-3.5 w-3.5" /></Button>
      </div>}
    </section>
  );
}

function JobDescription({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  const long = text.length > 160;
  return <div className="mt-1"><p className={`break-words text-xs leading-relaxed ${!open && long ? "line-clamp-3" : ""}`}>{text}</p>{long && <button type="button" className="mt-1 text-[11px] font-medium text-primary hover:underline" onClick={() => setOpen((v) => !v)}>{open ? "Show less" : "Show more"}</button>}</div>;
}
