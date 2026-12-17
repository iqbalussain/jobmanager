
import { Job, JobStatus } from "@/pages/Index";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/components/ui/status-badge";

interface JobStatusModalProps {
  isOpen: boolean;
  onClose: () => void;
  jobs: Job[];
  status: JobStatus | 'total' | 'active';
  title: string;
  onOpenJob?: (job: Job) => void;
}

export function JobStatusModal({ isOpen, onClose, jobs, status, title, onOpenJob }: JobStatusModalProps) {
  const getFilteredJobs = () => {
    switch (status) {
      case 'total':
        return jobs;
      case 'active':
        return jobs.filter(job => job.status === 'in-progress' || job.status === 'designing');
      default:
        return jobs.filter(job => job.status === status);
    }
  };

  const filteredJobs = getFilteredJobs();


  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-6xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold">{title} Jobs ({filteredJobs.length})</DialogTitle>
        </DialogHeader>
        
        <div className="mt-4">
          {filteredJobs.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">No jobs found for this status</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Job Order #</TableHead>
                  <TableHead>Title</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Assignee</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Due Date</TableHead>
                  <TableHead>Priority</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredJobs.map((job) => (
                  <TableRow
                    key={job.id}
                    onClick={onOpenJob ? () => { onClose(); onOpenJob(job); } : undefined}
                    className={onOpenJob ? "cursor-pointer hover:bg-muted/50" : undefined}
                  >
                    <TableCell className="font-mono">
                      {onOpenJob ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onClose();
                            onOpenJob(job);
                          }}
                          className="underline-offset-2 hover:underline focus-visible:underline focus-visible:outline-none"
                        >
                          {job.jobOrderNumber}
                        </button>
                      ) : (
                        job.jobOrderNumber
                      )}
                    </TableCell>
                    <TableCell className="font-medium">{job.title}</TableCell>
                    <TableCell>{job.customer}</TableCell>
                    <TableCell>{job.assignee || 'Unassigned'}</TableCell>
                    <TableCell>
                      <StatusBadge status={job.status} />
                    </TableCell>
                    <TableCell>{job.dueDate}</TableCell>
                    <TableCell>
                      <Badge variant={job.priority === 'high' ? 'destructive' : job.priority === 'medium' ? 'default' : 'secondary'}>
                        {job.priority}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
