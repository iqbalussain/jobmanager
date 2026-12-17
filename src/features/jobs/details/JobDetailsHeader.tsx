import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/components/ui/status-badge";
import { Button } from "@/components/ui/button";
import { FileText, MessageCircle, History, Printer } from "lucide-react";
import { Job } from "@/pages/Index";
import { useAuth } from "@/hooks/useAuth";
import { useQuery } from "@tanstack/react-query";
import { getProfileRole } from "@/data/profiles";
import { JobEditLog } from "@/features/jobs/details/JobEditLog";
import { downloadJobSheetPdf } from "@/utils/pdf/jobSheetPdf";
import { printJobSummary } from "@/utils/printJobSummary";

interface JobDetailsHeaderProps {
  job: Job;
  isEditMode: boolean;
  isSharing: boolean;
  onShareWhatsApp: () => void;
}

export function JobDetailsHeader({ 
  job, 
  isEditMode, 
  isSharing, 
  onShareWhatsApp 
}: JobDetailsHeaderProps) {
  const [showEditLog, setShowEditLog] = useState(false);
  const { user } = useAuth();

  const { data: userRole } = useQuery({
    queryKey: ["user-role", user?.id],
    queryFn: async () => {
      if (!user?.id) return null;
      return getProfileRole(user.id);
    },
    enabled: !!user?.id
  });

  const isAdmin = userRole === "admin";
  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "high": return "bg-red-100 dark:bg-red-500/15 text-red-800 dark:text-red-300 border-red-200 dark:border-red-500/30";
      case "medium": return "bg-yellow-100 dark:bg-yellow-500/15 text-yellow-800 dark:text-yellow-300 border-yellow-200 dark:border-yellow-500/30";
      case "low": return "bg-green-100 dark:bg-green-500/15 text-green-800 dark:text-green-300 border-green-200 dark:border-green-500/30";
      default: return "bg-muted text-foreground border-border";
    }
  };


  return (
    <>
      <div className="flex items-center gap-2 text-lg font-bold text-foreground sm:text-2xl">
        <FileText className="h-6 w-6 shrink-0 text-blue-600 dark:text-blue-300" />
        {isEditMode ? "Edit Job Order" : "Job Order Details"}
      </div>

      <div className="rounded-lg border border-blue-100 bg-accent p-3 dark:border-blue-500/30 sm:p-6">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <h3 className="break-words text-base font-semibold text-foreground sm:text-lg">Job Order #{job.jobOrderNumber}</h3>
            <div className="mt-2 flex flex-wrap gap-2">
              <Badge className={getPriorityColor(job.priority)}>
                {job.priority} priority
              </Badge>
              <StatusBadge status={job.status} />
            </div>
          </div>
          <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:justify-end">
            {isAdmin && !isEditMode && (
              <Button
                onClick={() => setShowEditLog(true)}
                variant="outline"
                size="sm"
                className="w-full whitespace-nowrap bg-card hover:bg-muted sm:w-auto"
              >
                <History className="w-4 h-4 me-2" />
                Log
              </Button>
            )}
            <Button
              onClick={onShareWhatsApp}
              disabled={isSharing}
              variant="outline"
              className="w-full whitespace-nowrap border-green-200 bg-green-50 text-green-700 hover:bg-green-100 dark:border-green-500/30 dark:bg-green-500/15 dark:text-green-300 sm:w-auto"
            >
              <MessageCircle className="w-4 h-4 me-2" />
              {isSharing ? 'Sharing...' : 'WhatsApp'}
            </Button>
            <Button
              onClick={() => printJobSummary(job)}
              variant="outline"
              className="w-full whitespace-nowrap bg-card hover:bg-muted sm:w-auto"
            >
              <Printer className="w-4 h-4 me-2" />
              Print Summary
            </Button>
            <Button
              onClick={() => downloadJobSheetPdf(job)}
              variant="outline"
              className="w-full whitespace-nowrap bg-card hover:bg-muted sm:w-auto"
            >
              <FileText className="w-4 h-4 me-2" />
              Download PDF
            </Button>
          </div>
        </div>
      </div>

      <JobEditLog
        jobOrderId={job.id}
        jobOrderNumber={job.jobOrderNumber}
        isOpen={showEditLog}
        onClose={() => setShowEditLog(false)}
      />
    </>
  );
}
