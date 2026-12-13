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
import confirmationVideo from "@/assets/videos/christmas-confirmation.mp4.asset.json";

interface ChristmasSuccessDialogProps {
  job: JobOrderRecord | null;
  onClose: () => void;
  onViewJob: (job: JobOrderRecord) => void;
}

export function ChristmasSuccessDialog({ job, onClose, onViewJob }: ChristmasSuccessDialogProps) {
  const open = Boolean(job && isChristmasSeasonActive() && CHRISTMAS_SETTINGS.giftPopup);

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => { if (!nextOpen) onClose(); }}>
      <DialogContent className="christmas-success-dialog w-[calc(100%-2rem)] max-w-lg max-h-[90dvh] overflow-y-auto border-amber-300/50 bg-[#fffaf0] p-0 text-[#101c35]">
        <div className="christmas-gift-glow" aria-hidden="true" />
        <DialogHeader className="relative z-10 px-6 pt-7 text-center sm:text-center">
          <div className="christmas-gift-stage" aria-hidden="true">
            <span className="christmas-gift-spark christmas-gift-spark-one">✦</span>
            <span className="christmas-gift-spark christmas-gift-spark-two">✧</span>
            <video
              className="christmas-gift-video"
              src={confirmationVideo.url}
              muted
              playsInline
              autoPlay={!window.matchMedia("(prefers-reduced-motion: reduce)").matches}
              loop
              preload="metadata"
              aria-label="Santa celebrates your new job order"
            />
          </div>
          <DialogTitle className="text-xl text-[#101c35] sm:text-2xl">New Job Order Created Successfully!</DialogTitle>
          <DialogDescription className="text-[#8b1728]">
            A little Christmas magic. Your job has been saved successfully.
          </DialogDescription>
          {job && (
            <p className="pt-1 text-sm text-[#101c35]/75">
              Job order <strong className="font-mono text-[#8b1728]">{job.job_order_number}</strong> is ready.
            </p>
          )}
        </DialogHeader>
        <DialogFooter className="relative z-10 gap-2 border-t border-amber-200/60 px-6 py-4 sm:justify-center">
          <Button type="button" variant="outline" className="border-[#101c35]/20 bg-transparent text-[#101c35] hover:bg-[#101c35]/5 hover:text-[#101c35]" onClick={onClose}>
            Continue to images
          </Button>
          <Button type="button" className="bg-[#d9ad50] text-[#101c35] hover:bg-[#e6c576]" disabled={!job} onClick={() => job && onViewJob(job)}>
            View Job Order
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
