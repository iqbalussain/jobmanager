import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { CHRISTMAS_SETTINGS, isChristmasSeasonActive } from "@/lib/christmasSeason";
import type { JobOrderRecord } from "@/types/jobOrder";

interface ChristmasSuccessDialogProps {
  job: JobOrderRecord | null;
  onClose: () => void;
  onViewJob: (job: JobOrderRecord) => void;
}

export function ChristmasSuccessDialog({ job, onClose, onViewJob }: ChristmasSuccessDialogProps) {
  const open = Boolean(job && isChristmasSeasonActive() && CHRISTMAS_SETTINGS.giftPopup);

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => { if (!nextOpen) onClose(); }}>
      <DialogContent className="christmas-success-dialog w-[calc(100%-2rem)] max-w-lg overflow-hidden border-amber-300/50 bg-[#101c35] p-0 text-white">
        <div className="christmas-gift-glow" aria-hidden="true" />
        <DialogHeader className="relative z-10 px-6 pt-7 text-center sm:text-center">
          <div className="christmas-gift-stage" aria-hidden="true">
            <div className="christmas-gift-box"><span /><i /></div>
            <span className="christmas-gift-spark christmas-gift-spark-one">✦</span>
            <span className="christmas-gift-spark christmas-gift-spark-two">✧</span>
            <video
              className="christmas-gift-video"
              src="/Vid%201.mp4"
              muted
              playsInline
              autoPlay={!window.matchMedia("(prefers-reduced-motion: reduce)").matches}
              loop
              preload="metadata"
            />
          </div>
          <DialogTitle className="text-xl text-white sm:text-2xl">New Job Order Created Successfully!</DialogTitle>
          <DialogDescription className="text-amber-100/85">
            HO HO HO! SANTA HAS DELIVERED ANOTHER SUCCESSFUL JOB ORDER!
          </DialogDescription>
          {job && (
            <p className="pt-1 text-sm text-white/75">
              Job order <strong className="font-mono text-amber-300">{job.job_order_number}</strong> is ready.
            </p>
          )}
        </DialogHeader>
        <DialogFooter className="relative z-10 gap-2 border-t border-white/10 bg-white/5 px-6 py-4 sm:justify-center">
          <Button type="button" variant="outline" className="border-white/30 bg-transparent text-white hover:bg-white/10 hover:text-white" onClick={onClose}>
            Close
          </Button>
          <Button type="button" className="bg-[#d9ad50] text-[#101c35] hover:bg-[#e6c576]" disabled={!job} onClick={() => job && onViewJob(job)}>
            View Job Order
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
