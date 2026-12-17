
import { Job } from "@/pages/Index";
import { Dialog, DialogContent, DialogHeader } from "@/components/ui/dialog";
import { JobDetailsHeader } from "@/features/jobs/details/JobDetailsHeader";
import { JobDetailsForm } from "@/features/jobs/details/JobDetailsForm";
import { JobDetailsActions } from "@/features/jobs/details/JobDetailsActions";
import { InvoiceNumberSection } from "@/features/jobs/details/InvoiceNumberSection";
import { useJobDetails } from "@/hooks/useJobDetails";

interface JobDetailsProps {
  isOpen: boolean;
  onClose: () => void;
  job: Job | null;
  isEditMode?: boolean;
  onJobUpdated?: (updatedJob: any) => void;
}

export function JobDetails({ isOpen, onClose, job, isEditMode = false }: JobDetailsProps) {
  const {
    editData,
    setEditData,
    invoiceNumber,
    setInvoiceNumber,
    isLoading,
    isSharing,
    canEditInvoice,
    handleSave,
    handleShareWhatsApp
  } = useJobDetails({ job, isEditMode, onClose });

  if (!job) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <JobDetailsHeader 
            job={job}
            isEditMode={isEditMode}
            isSharing={isSharing}
            onShareWhatsApp={handleShareWhatsApp}
          />
        </DialogHeader>

        <div className="space-y-6">
          <InvoiceNumberSection
            invoiceNumber={invoiceNumber}
            onInvoiceNumberChange={setInvoiceNumber}
            canEditInvoice={canEditInvoice}
          />

          <JobDetailsForm
            job={job}
            isEditMode={isEditMode}
            editData={editData}
            onEditDataChange={setEditData}
          />

          <JobDetailsActions
            isEditMode={isEditMode}
            isLoading={isLoading}
            onClose={onClose}
            onSave={handleSave}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}
