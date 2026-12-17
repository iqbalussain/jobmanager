import { useRef } from "react";
import { ExternalLink, FileDown, MessageCircle } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { JobDetailsForm } from "@/features/jobs/details/JobDetailsForm";
import { JobDetailsActions } from "@/features/jobs/details/JobDetailsActions";
import { SelectedJobApproval } from "@/features/dashboard/SelectedJobApproval";
import { InvoiceNumberSection } from "@/features/jobs/details/InvoiceNumberSection";
import { JobOrderItemsForm } from "@/features/jobs/JobOrderItemsForm";
import { JobImageGallery } from "@/components/image-upload/JobImageGallery";
import { JobWorkflowTimeline } from "@/features/jobs/details/workspace/JobWorkflowTimeline";
import { JobNotes } from "@/features/jobs/details/workspace/JobNotes";
import { JobHistory } from "@/features/jobs/details/workspace/JobHistory";
import { useJobDetails } from "@/hooks/useJobDetails";
import { useJobActions } from "@/hooks/useJobActions";
import { downloadJobSheetPdf } from "@/utils/pdf/jobSheetPdf";
import { STATUS_META } from "@/lib/status";
import { gsap, useGSAP, useMotionOK, MOTION_EASE } from "@/lib/motion";
import { formatOmaniRial } from "@/utils/currency";
import type { DashboardJob as Job, JobStatus } from "@/types/jobOrder";

export interface JobDetailsModalProps {
  /** Job to show; the modal is open while `jobId` is set. */
  jobId: string | null;
  jobs: Job[];
  loading: boolean;
  onClose: () => void;
  onOpenInTab: (job: Pick<Job, "id" | "jobOrderNumber">) => void;
}

const Fact = ({ k, v }: { k: string; v?: string | null }) => (
  <div className="min-w-0">
    <dt className="text-xs text-muted-foreground">{k}</dt>
    <dd className="truncate text-sm font-medium">{v || "Not set"}</dd>
  </div>
);

const named = (n?: string | null) => (n && n !== "Unassigned" ? n : null);

function ModalBody({ job, onClose, onOpenInTab }: { job: Job; onClose: () => void; onOpenInTab: JobDetailsModalProps["onOpenInTab"] }) {
  const d = useJobDetails({ job, isEditMode: false, onClose });
  const { setJobStatus } = useJobActions();
  const bodyRef = useRef<HTMLDivElement>(null);
  const motionOk = useMotionOK();

  useGSAP(
    () => {
      if (!motionOk.current || !bodyRef.current) return;
      gsap.fromTo(
        ".modal-stagger",
        { opacity: 0, y: 8 },
        { opacity: 1, y: 0, duration: 0.24, stagger: 0.05, ease: MOTION_EASE.out, clearProps: "transform,opacity" },
      );
    },
    { scope: bodyRef, dependencies: [job.id] },
  );

  return (
    <div ref={bodyRef} className="space-y-3">
      <DialogHeader className="modal-stagger space-y-2 pe-8 text-start">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-xs font-semibold text-primary">#{job.jobOrderNumber}</span>
          {job.priority === "high" && (
            <span className="rounded-md border border-rose-300 px-1.5 text-xs font-semibold text-rose-700 dark:border-rose-400/40 dark:text-rose-300">High priority</span>
          )}
        </div>
        <DialogTitle className="text-lg leading-snug">{job.title || "Job Order"}</DialogTitle>
        <DialogDescription>{job.customer || "Unknown customer"}</DialogDescription>
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <Select value={job.status} onValueChange={(value) => { void setJobStatus(job.id, value as JobStatus); }}>
            <SelectTrigger className="h-8 w-auto min-w-[9rem] gap-2 text-xs" aria-label="Job status">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(STATUS_META).map(([value, meta]) => (
                <SelectItem key={value} value={value}>{meta.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button type="button" variant="outline" size="sm" className="h-8 gap-1.5" onClick={() => downloadJobSheetPdf(job)}>
            <FileDown className="h-4 w-4" aria-hidden /> Download PDF
          </Button>
          <Button type="button" variant="outline" size="sm" className="h-8 gap-1.5" onClick={d.handleShareWhatsApp} disabled={d.isSharing}>
            <MessageCircle className="h-4 w-4" aria-hidden /> {d.isSharing ? "Sharing…" : "WhatsApp"}
          </Button>
          <Button type="button" variant="ghost" size="icon" className="ms-auto h-8 w-8" title="Open in tab" aria-label="Open in tab" onClick={() => { onClose(); onOpenInTab(job); }}>
            <ExternalLink className="h-4 w-4" aria-hidden />
          </Button>
        </div>
      </DialogHeader>

      {job.approval_status === "pending_approval" && (
        <div className="modal-stagger">
          <SelectedJobApproval key={job.id} jobId={job.id} />
        </div>
      )}

      <div className="modal-stagger rounded-xl border bg-card/80 p-3">
        <JobWorkflowTimeline job={job} />
      </div>

      <Tabs defaultValue="details" className="modal-stagger min-w-0">
        <TabsList aria-label="Job sections" className="mb-3 flex h-9 w-full justify-start overflow-x-auto p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <TabsTrigger value="details" className="h-full shrink-0 px-3 text-xs">Details &amp; Brief</TabsTrigger>
          <TabsTrigger value="artwork" className="h-full shrink-0 px-3 text-xs">Artwork &amp; Items</TabsTrigger>
          <TabsTrigger value="invoice" className="h-full shrink-0 px-3 text-xs">Invoice</TabsTrigger>
          <TabsTrigger value="notes" className="h-full shrink-0 px-3 text-xs">Notes &amp; History</TabsTrigger>
        </TabsList>

        <TabsContent value="details" className="mt-0 space-y-3">
          <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 rounded-xl border bg-muted/40 p-3 sm:grid-cols-3">
            <Fact k="Branch" v={job.branch} />
            <Fact k="Designer" v={named(job.designer)} />
            <Fact k="Assignee" v={named(job.assignee)} />
            <Fact k="Salesman" v={named(job.salesman)} />
            <Fact k="Due date" v={job.dueDate} />
            <Fact k="Total value" v={job.totalValue ? formatOmaniRial(Number(job.totalValue)) : null} />
          </dl>
          <div className="rounded-xl border p-3">
            <h3 className="mb-1.5 text-[13px] font-semibold">Job brief</h3>
            <p className="whitespace-pre-wrap text-sm">
              {job.jobOrderDetails || <span className="text-muted-foreground">No brief was entered for this job.</span>}
            </p>
          </div>
          <JobDetailsForm job={job} isEditMode={false} editData={d.editData} onEditDataChange={d.setEditData} />
        </TabsContent>

        <TabsContent value="artwork" className="mt-0 space-y-3">
          <div className="rounded-xl border p-3">
            <h3 className="mb-2 text-[13px] font-semibold">Artwork and images</h3>
            <JobImageGallery jobOrderId={job.id} canEdit={false} />
          </div>
          <div className="rounded-xl border p-3">
            <h3 className="mb-2 text-[13px] font-semibold">Items</h3>
            <JobOrderItemsForm jobOrderId={job.id} readOnly />
          </div>
        </TabsContent>

        <TabsContent value="invoice" className="mt-0 space-y-3">
          <div className="space-y-3 rounded-xl border p-3">
            <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5">
              <Fact k="Invoice number" v={job.invoiceNumber} />
              <Fact k="Total value" v={job.totalValue ? formatOmaniRial(Number(job.totalValue)) : null} />
            </dl>
            <InvoiceNumberSection invoiceNumber={d.invoiceNumber} onInvoiceNumberChange={d.setInvoiceNumber} canEditInvoice={d.canEditInvoice} />
          </div>
          {d.canEditInvoice && (
            <JobDetailsActions isEditMode isLoading={d.isLoading} onClose={onClose} onSave={d.handleSave} />
          )}
        </TabsContent>

        <TabsContent value="notes" className="mt-0 space-y-3">
          <div className="rounded-xl border p-3">
            <h3 className="mb-2 text-[13px] font-semibold">Notes</h3>
            <JobNotes jobId={job.id} />
          </div>
          <div className="rounded-xl border p-3">
            <h3 className="mb-2 text-[13px] font-semibold">History</h3>
            <JobHistory jobId={job.id} jobOrderNumber={job.jobOrderNumber} />
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

/**
 * One centered popup for a job. Opened with a single click from the Jobs board and the Dashboard;
 * the page underneath stays mounted so filters and scroll position are preserved.
 */
export function JobDetailsModal({ jobId, jobs, loading, onClose, onOpenInTab }: JobDetailsModalProps) {
  const job = jobId ? jobs.find((item) => item.id === jobId) ?? null : null;

  return (
    <Dialog open={jobId !== null} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="max-h-[90dvh] w-[94vw] max-w-3xl overflow-y-auto">
        {job ? (
          <ModalBody key={job.id} job={job} onClose={onClose} onOpenInTab={onOpenInTab} />
        ) : loading ? (
          <div className="space-y-4">
            <DialogTitle className="sr-only">Loading job</DialogTitle>
            <DialogDescription className="sr-only">Loading job details</DialogDescription>
            <Skeleton className="h-7 w-2/3" /><Skeleton className="h-16 w-full" /><Skeleton className="h-40 w-full" />
          </div>
        ) : (
          <div className="space-y-3">
            <DialogTitle>This job isn’t available</DialogTitle>
            <DialogDescription>It may have been deleted, or it hasn’t synced to this device yet.</DialogDescription>
            <Button onClick={onClose}>Close</Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
