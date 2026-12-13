import { useEffect, useMemo, useRef, useState } from "react";
import { endOfDay, format } from "date-fns";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Calendar as CalendarIcon,
  Download,
  Eye,
  Loader2,
  Pencil,
  RefreshCw,
  RotateCcw,
  Search,
  X,
} from "lucide-react";
import type { Job, JobStatus } from "@/pages/Index";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { StatusBadge } from "@/components/ui/status-badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "@/components/shell/PageHeader";
import { JobHistory } from "@/components/job-details/workspace/JobHistory";
import { hasUserRole } from "@/data/profiles";
import { updateJobFields } from "@/data/jobs";
import { useDexieJobs, type JobFilters } from "@/hooks/useDexieJobs";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { updateJobInCache } from "@/services/syncService";
import { cn } from "@/lib/utils";
import { formatOmaniRial } from "@/utils/currency";
import { JobDetails } from "@/components/JobDetails";
import { transformDexieJobOrder } from "@/utils/jobOrderTransforms";

const PAGE_SIZE = 50;
const JOB_STATUSES: JobStatus[] = [
  "pending",
  "in-progress",
  "designing",
  "completed",
  "finished",
  "cancelled",
  "invoiced",
  "out",
  "foc_sample",
];
const STATUS_LABELS: Record<JobStatus, string> = {
  pending: "Pending",
  "in-progress": "In Progress",
  designing: "Designing",
  completed: "Completed",
  finished: "Finished",
  cancelled: "Cancelled",
  invoiced: "Invoiced",
  out: "Out",
  foc_sample: "FOC Sample",
};

type SortKey = "job_order_number" | "created_at" | "customer_name" | "branch" | "salesman_name" | "status" | "total_value" | "invoice_number";
type SortDirection = "asc" | "desc";

interface AdminJobManagementProps {
  onViewDetails?: (job: Job) => void;
  onStatusChange?: (jobId: string, status: string) => void;
  onStatusUpdate?: (jobId: string, status: JobStatus) => void;
  onJobDataUpdate?: (jobData: { id: string; [key: string]: unknown }) => void;
}

function csvCell(value: unknown) {
  let text = String(value ?? "");
  if (/^[=+\-@]/.test(text)) text = `'${text}`;
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function AdminJobManagement({ onStatusUpdate, onStatusChange, onJobDataUpdate }: AdminJobManagementProps) {
  const { toast } = useToast();
  const { user } = useAuth();
  const searchRef = useRef<HTMLInputElement>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [page, setPage] = useState(1);
  const [salesmanFilter, setSalesmanFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [customerFilter, setCustomerFilter] = useState("all");
  const [branchFilter, setBranchFilter] = useState("all");
  const [searchFilter, setSearchFilter] = useState("");
  const [dateFilter, setDateFilter] = useState<{ from: Date | undefined; to?: Date } | null>(null);
  const [sortKey, setSortKey] = useState<SortKey>("created_at");
  const [sortDirection, setSortDirection] = useState<SortDirection>("desc");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [batchStatus, setBatchStatus] = useState<JobStatus>("pending");
  const [invoiceNumber, setInvoiceNumber] = useState("");
  const [totalValue, setTotalValue] = useState("");
  const [isSavingInspector, setIsSavingInspector] = useState(false);
  const [isBatchUpdating, setIsBatchUpdating] = useState(false);
  const [jumpPage, setJumpPage] = useState("");
  const [fullDetailsJob, setFullDetailsJob] = useState<Job | null>(null);
  const [fullDetailsEditMode, setFullDetailsEditMode] = useState(false);

  const filters: JobFilters = {
    status: statusFilter,
    branch: branchFilter,
    salesman: salesmanFilter,
    customer: customerFilter,
    search: searchFilter,
    dateFrom: dateFilter?.from,
    dateTo: dateFilter?.to ? endOfDay(dateFilter.to) : undefined,
  };
  const {
    jobs: filteredJobs,
    totalCount,
    isLoading,
    isSyncing,
    syncError,
    filterOptions,
    refresh,
  } = useDexieJobs(filters, page, PAGE_SIZE, true);

  useEffect(() => {
    setPage(1);
    setSelectedIds([]);
  }, [salesmanFilter, statusFilter, customerFilter, branchFilter, searchFilter, dateFilter]);

  useEffect(() => {
    if (!user) {
      setIsAdmin(false);
      return;
    }
    let active = true;
    hasUserRole(user.id, "admin")
      .then((result) => {
        if (active) setIsAdmin(result);
      })
      .catch((error: unknown) => {
        console.error("Failed to check admin access:", error);
        if (active) toast({ title: "Access check failed", description: "Could not verify administrator access.", variant: "destructive" });
      });
    return () => {
      active = false;
    };
  }, [user, toast]);

  useEffect(() => {
    const handleSlashShortcut = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (event.key === "/" && !event.ctrlKey && !event.metaKey && !event.altKey &&
        !target?.closest("input, textarea, select, [contenteditable='true']")) {
        event.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handleSlashShortcut);
    return () => window.removeEventListener("keydown", handleSlashShortcut);
  }, []);

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  const selectedJob = filteredJobs.find((job) => job.id === selectedJobId) ?? null;
  const selectedInvoice = selectedJob?.invoice_number;
  const selectedValue = selectedJob?.total_value;
  const sortedJobs = useMemo(() => [...filteredJobs].sort((a, b) => {
    const left = a[sortKey];
    const right = b[sortKey];
    const comparison = sortKey === "total_value"
      ? Number(left ?? 0) - Number(right ?? 0)
      : String(left ?? "").localeCompare(String(right ?? ""), undefined, { numeric: true, sensitivity: "base" });
    return sortDirection === "asc" ? comparison : -comparison;
  }), [filteredJobs, sortDirection, sortKey]);
  const pageJobs = sortedJobs.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const activeFilterCount = [
    searchFilter.trim() !== "",
    salesmanFilter !== "all",
    customerFilter !== "all",
    branchFilter !== "all",
    statusFilter !== "all",
    dateFilter !== null,
  ].filter(Boolean).length;
  const filteredRevenue = filteredJobs.reduce((sum, job) => sum + Number(job.total_value ?? 0), 0);
  const pendingCount = filteredJobs.filter((job) => job.status === "pending").length;
  const invoicedCount = filteredJobs.filter((job) => job.status === "invoiced").length;
  const allPageSelected = pageJobs.length > 0 && pageJobs.every((job) => selectedIds.includes(job.id));

  useEffect(() => {
    if (!selectedJobId) return;
    setInvoiceNumber(selectedInvoice ?? "");
    setTotalValue(String(selectedValue ?? ""));
  }, [selectedJobId, selectedInvoice, selectedValue]);

  const clearAllFilters = () => {
    setSalesmanFilter("all");
    setCustomerFilter("all");
    setBranchFilter("all");
    setStatusFilter("all");
    setSearchFilter("");
    setDateFilter(null);
    setPage(1);
  };

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortDirection((direction) => direction === "asc" ? "desc" : "asc");
    else {
      setSortKey(key);
      setSortDirection(key === "created_at" ? "desc" : "asc");
    }
  };

  const exportCsv = () => {
    const headers = ["Job Order #", "Date", "Customer", "Branch", "Staff", "Status", "Value (OMR)", "Invoice"];
    const rows = sortedJobs.map((job) => [
      job.job_order_number,
      job.created_at,
      job.customer_name,
      job.branch,
      job.salesman_name,
      STATUS_LABELS[job.status],
      Number(job.total_value ?? 0).toFixed(3),
      job.invoice_number,
    ]);
    const csv = [headers, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `job-orders-${format(new Date(), "yyyy-MM-dd")}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast({ title: "Export complete", description: `${sortedJobs.length} filtered jobs exported.` });
  };

  const updateStatus = async (jobId: string, status: JobStatus) => {
    if (!user) throw new Error("A signed-in user is required to update jobs.");
    await updateJobFields(jobId, { status });
    await updateJobInCache(jobId, user.id);
    onStatusUpdate?.(jobId, status);
    onStatusChange?.(jobId, status);
  };

  const applyBatchStatus = async () => {
    setIsBatchUpdating(true);
    let updated = 0;
    const failures: string[] = [];
    for (const id of selectedIds) {
      try {
        await updateStatus(id, batchStatus);
        updated++;
      } catch (error) {
        console.error(`Failed to update job ${id}:`, error);
        failures.push(id);
      }
    }
    setIsBatchUpdating(false);
    setSelectedIds(failures);
    if (failures.length) {
      toast({
        title: "Some jobs were not updated",
        description: `${updated} updated; ${failures.length} failed. Failed jobs remain selected.`,
        variant: "destructive",
      });
    } else {
      toast({ title: "Batch update complete", description: `${updated} jobs set to ${STATUS_LABELS[batchStatus]}.` });
    }
  };

  const saveInspector = async () => {
    if (!selectedJob || !user) {
      toast({ title: "Update failed", description: "A signed-in user is required to save job details.", variant: "destructive" });
      return;
    }
    const parsedValue = Number(totalValue);
    if (totalValue.trim() !== "" && (!Number.isFinite(parsedValue) || parsedValue < 0)) {
      toast({ title: "Invalid value", description: "Enter a valid non-negative job value.", variant: "destructive" });
      return;
    }
    setIsSavingInspector(true);
    try {
      const updates = {
        invoice_number: invoiceNumber.trim() || null,
        total_value: totalValue.trim() === "" ? null : parsedValue,
      };
      await updateJobFields(selectedJob.id, updates);
      await updateJobInCache(selectedJob.id, user.id);
      onJobDataUpdate?.({ id: selectedJob.id, ...updates });
      toast({ title: "Job details saved" });
    } catch (error) {
      toast({ title: "Save failed", description: error instanceof Error ? error.message : "Unable to save job details.", variant: "destructive" });
    } finally {
      setIsSavingInspector(false);
    }
  };

  if (!isAdmin) return <div className="p-6">Access Denied</div>;

  const SortButton = ({ label, column }: { label: string; column: SortKey }) => {
    const active = sortKey === column;
    const Icon = active ? (sortDirection === "asc" ? ArrowUp : ArrowDown) : ArrowUpDown;
    return (
      <button type="button" className="inline-flex items-center gap-1 font-medium hover:text-foreground" onClick={() => toggleSort(column)}>
        {label}<Icon aria-hidden className="h-3.5 w-3.5" />
      </button>
    );
  };

  const jobTable = (
    <div className="min-h-[22rem] min-w-0 flex-1 overflow-auto">
      <Table>
        <TableHeader className="sticky top-0 z-10 bg-muted/95 backdrop-blur">
          <TableRow className="hover:bg-transparent">
            <TableHead className="w-9">
              <Checkbox aria-label="Select all jobs on this page" checked={allPageSelected} onCheckedChange={(checked) => {
                setSelectedIds((ids) => checked
                  ? Array.from(new Set([...ids, ...pageJobs.map((job) => job.id)]))
                  : ids.filter((id) => !pageJobs.some((job) => job.id === id)));
              }} />
            </TableHead>
            <TableHead><SortButton label="Job Order #" column="job_order_number" /></TableHead>
            <TableHead><SortButton label="Date" column="created_at" /></TableHead>
            <TableHead><SortButton label="Customer" column="customer_name" /></TableHead>
            <TableHead><SortButton label="Branch" column="branch" /></TableHead>
            <TableHead><SortButton label="Staff" column="salesman_name" /></TableHead>
            <TableHead><SortButton label="Status" column="status" /></TableHead>
            <TableHead className="text-end"><SortButton label="Value" column="total_value" /></TableHead>
            <TableHead><SortButton label="Invoice" column="invoice_number" /></TableHead>
            <TableHead className="w-24 text-end">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading ? (
            <TableRow><TableCell colSpan={10} className="py-12 text-center text-muted-foreground"><Loader2 className="mx-auto mb-2 h-5 w-5 animate-spin" />Loading local job cache…</TableCell></TableRow>
          ) : pageJobs.length === 0 ? (
            <TableRow><TableCell colSpan={10} className="py-12 text-center text-muted-foreground">No jobs match these filters.</TableCell></TableRow>
          ) : pageJobs.map((job) => (
            <TableRow
              key={job.id}
              aria-selected={selectedJobId === job.id}
              className={cn("cursor-pointer text-xs", selectedJobId === job.id && "bg-accent/60")}
              onClick={() => setSelectedJobId(job.id)}
            >
              <TableCell onClick={(event) => event.stopPropagation()}>
                <Checkbox aria-label={`Select job ${job.job_order_number}`} checked={selectedIds.includes(job.id)} onCheckedChange={(checked) => {
                  setSelectedIds((ids) => checked ? [...ids, job.id] : ids.filter((id) => id !== job.id));
                }} />
              </TableCell>
              <TableCell className="whitespace-nowrap font-mono font-medium">{job.job_order_number || "—"}</TableCell>
              <TableCell className="whitespace-nowrap tabular-nums">{job.created_at ? format(new Date(job.created_at), "dd MMM yyyy") : "—"}</TableCell>
              <TableCell className="max-w-40 truncate">{job.customer_name || "Unknown Customer"}</TableCell>
              <TableCell className="max-w-28 truncate">{job.branch || "—"}</TableCell>
              <TableCell className="max-w-32 truncate">{job.salesman_name || "Unassigned"}</TableCell>
              <TableCell><StatusBadge status={job.status} /></TableCell>
              <TableCell className="whitespace-nowrap text-end font-mono tabular-nums">{formatOmaniRial(job.total_value)}</TableCell>
              <TableCell className="max-w-28 truncate font-mono">{job.invoice_number || "—"}</TableCell>
              <TableCell className="text-end">
                <div className="flex justify-end gap-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    aria-label={`View job ${job.job_order_number}`}
                    onClick={(event) => {
                      event.stopPropagation();
                      setFullDetailsJob(transformDexieJobOrder(job));
                      setFullDetailsEditMode(false);
                    }}
                  >
                    <Eye className="h-4 w-4" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    aria-label={`Edit job ${job.job_order_number}`}
                    onClick={(event) => {
                      event.stopPropagation();
                      setFullDetailsJob(transformDexieJobOrder(job));
                      setFullDetailsEditMode(true);
                    }}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );

  return (
    <div className="workspace-page flex min-h-0 flex-1 flex-col gap-3 overflow-hidden">
      <PageHeader title="Admin Job Management" />

      <section aria-label="Job actions and filters" className="shrink-0 border bg-card px-3 py-2">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-52 flex-1 sm:max-w-xs">
            <Search aria-hidden className="absolute start-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input ref={searchRef} aria-label="Search jobs" placeholder="Search jobs  /" value={searchFilter} onChange={(event) => setSearchFilter(event.target.value)} className="h-9 ps-8" />
          </div>
          <Select value={branchFilter} onValueChange={setBranchFilter}>
            <SelectTrigger aria-label="Filter by branch" className="h-9 w-auto min-w-28"><SelectValue placeholder="Branch" /></SelectTrigger>
            <SelectContent><SelectItem value="all">All branches</SelectItem>{filterOptions.branches.map((value) => <SelectItem key={value} value={value}>{value}</SelectItem>)}</SelectContent>
          </Select>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger aria-label="Filter by status" className="h-9 w-auto min-w-28"><SelectValue placeholder="Status" /></SelectTrigger>
            <SelectContent><SelectItem value="all">All statuses</SelectItem>{JOB_STATUSES.map((value) => <SelectItem key={value} value={value}>{STATUS_LABELS[value]}</SelectItem>)}</SelectContent>
          </Select>
          <Select value={salesmanFilter} onValueChange={setSalesmanFilter}>
            <SelectTrigger aria-label="Filter by salesman" className="h-9 w-auto min-w-32"><SelectValue placeholder="Salesman" /></SelectTrigger>
            <SelectContent><SelectItem value="all">All salesmen</SelectItem>{filterOptions.salesmen.map((value) => <SelectItem key={value} value={value}>{value}</SelectItem>)}</SelectContent>
          </Select>
          <Select value={customerFilter} onValueChange={setCustomerFilter}>
            <SelectTrigger aria-label="Filter by customer" className="h-9 w-auto min-w-32"><SelectValue placeholder="Customer" /></SelectTrigger>
            <SelectContent><SelectItem value="all">All customers</SelectItem>{filterOptions.customers.map((value) => <SelectItem key={value} value={value}>{value}</SelectItem>)}</SelectContent>
          </Select>
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" className={cn("h-9 gap-2 font-normal", !dateFilter && "text-muted-foreground")}>
                <CalendarIcon className="h-4 w-4" />
                {dateFilter?.from ? `${format(dateFilter.from, "dd MMM")}${dateFilter.to ? ` – ${format(dateFilter.to, "dd MMM")}` : ""}` : "Date"}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="end"><Calendar mode="range" selected={dateFilter ?? undefined} onSelect={setDateFilter} numberOfMonths={1} /></PopoverContent>
          </Popover>
          {activeFilterCount > 0 && (
            <Button variant="ghost" size="sm" className="h-9 gap-1.5" onClick={clearAllFilters}>
              <RotateCcw className="h-3.5 w-3.5" />{activeFilterCount} filters<X className="h-3.5 w-3.5" />
            </Button>
          )}
          <span className="hidden h-6 border-s sm:block" />
          <Button variant="outline" size="sm" className="h-9 gap-1.5" onClick={exportCsv} disabled={isLoading || sortedJobs.length === 0}><Download className="h-4 w-4" />Export CSV</Button>
          <Button variant="outline" size="sm" className="h-9 gap-1.5" onClick={refresh} disabled={isSyncing}><RefreshCw className={cn("h-4 w-4", isSyncing && "animate-spin")} />Sync cache</Button>
        </div>
        {selectedIds.length > 0 && (
          <div className="mt-2 flex flex-wrap items-center gap-2 border-t pt-2">
            <span className="text-xs font-medium">{selectedIds.length} selected</span>
            <Select value={batchStatus} onValueChange={(value) => setBatchStatus(value as JobStatus)}>
              <SelectTrigger aria-label="Batch status" className="h-8 w-40"><SelectValue /></SelectTrigger>
              <SelectContent>{JOB_STATUSES.map((value) => <SelectItem key={value} value={value}>{STATUS_LABELS[value]}</SelectItem>)}</SelectContent>
            </Select>
            <Button size="sm" className="h-8" onClick={applyBatchStatus} disabled={isBatchUpdating}>
              {isBatchUpdating && <Loader2 className="me-1 h-3.5 w-3.5 animate-spin" />}Apply status
            </Button>
            <Button size="sm" variant="ghost" className="h-8" onClick={() => setSelectedIds([])}>Clear selection</Button>
          </div>
        )}
      </section>

      {syncError && <p role="status" className="shrink-0 text-xs text-destructive">Sync issue: {syncError}</p>}

      <div className="flex min-h-0 flex-1 flex-col gap-3 xl:flex-row">
        <section aria-label="Job orders" className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden border bg-card">
          {jobTable}
        </section>

        {selectedJob && (
          <aside aria-label="Job inspector" className="max-h-[45vh] shrink-0 overflow-y-auto border bg-card p-4 xl:max-h-none xl:w-80">
            <div className="flex items-start justify-between gap-2 border-b pb-3">
              <div className="min-w-0">
                <h2 className="truncate font-mono text-sm font-semibold">{selectedJob.job_order_number}</h2>
                <p className="mt-1 truncate text-xs text-muted-foreground">{selectedJob.customer_name || "Unknown Customer"}</p>
              </div>
              <div className="flex shrink-0 gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7"
                  aria-label="View full job details"
                  onClick={() => {
                    setFullDetailsJob(transformDexieJobOrder(selectedJob));
                    setFullDetailsEditMode(false);
                  }}
                >
                  <Eye className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7"
                  aria-label="Edit full job details"
                  onClick={() => {
                    setFullDetailsJob(transformDexieJobOrder(selectedJob));
                    setFullDetailsEditMode(true);
                  }}
                >
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button type="button" variant="ghost" size="icon" className="h-7 w-7" aria-label="Close inspector" onClick={() => setSelectedJobId(null)}><X className="h-4 w-4" /></Button>
              </div>
            </div>
            <div className="space-y-4 py-4">
              <div className="flex items-center justify-between gap-2"><span className="text-xs text-muted-foreground">Status</span><Select value={selectedJob.status} onValueChange={(value) => {
                void updateStatus(selectedJob.id, value as JobStatus).then(() => toast({ title: "Status updated" })).catch((error: unknown) => toast({ title: "Update failed", description: error instanceof Error ? error.message : "Unable to update status.", variant: "destructive" }));
              }}><SelectTrigger className="h-8 w-36"><SelectValue /></SelectTrigger><SelectContent>{JOB_STATUSES.map((value) => <SelectItem key={value} value={value}>{STATUS_LABELS[value]}</SelectItem>)}</SelectContent></Select></div>
              <dl className="grid grid-cols-2 gap-x-3 gap-y-3 text-xs">
                <div><dt className="text-muted-foreground">Branch</dt><dd className="mt-1 font-medium">{selectedJob.branch || "Not set"}</dd></div>
                <div><dt className="text-muted-foreground">Salesman</dt><dd className="mt-1 truncate font-medium">{selectedJob.salesman_name || "Unassigned"}</dd></div>
                <div><dt className="text-muted-foreground">Created</dt><dd className="mt-1 font-medium">{selectedJob.created_at ? format(new Date(selectedJob.created_at), "dd MMM yyyy") : "Not set"}</dd></div>
                <div><dt className="text-muted-foreground">Due date</dt><dd className="mt-1 font-medium">{selectedJob.due_date ? format(new Date(selectedJob.due_date), "dd MMM yyyy") : "Not set"}</dd></div>
              </dl>
              <div className="space-y-2 border-t pt-3">
                <label htmlFor="inspector-invoice" className="text-xs font-medium">Invoice number</label>
                <Input id="inspector-invoice" value={invoiceNumber} onChange={(event) => setInvoiceNumber(event.target.value)} className="h-9" />
                <label htmlFor="inspector-value" className="block pt-1 text-xs font-medium">Job value (OMR)</label>
                <Input id="inspector-value" type="number" min="0" step="0.001" value={totalValue} onChange={(event) => setTotalValue(event.target.value)} className="h-9 font-mono tabular-nums" />
                <Button type="button" size="sm" className="w-full" onClick={saveInspector} disabled={isSavingInspector}>
                  {isSavingInspector && <Loader2 className="me-1 h-4 w-4 animate-spin" />}Save invoice & value
                </Button>
              </div>
              <div className="border-t pt-3">
                <h3 className="mb-2 text-xs font-semibold">Audit trail</h3>
                <JobHistory jobId={selectedJob.id} jobOrderNumber={selectedJob.job_order_number} />
              </div>
            </div>
          </aside>
        )}
      </div>

      <footer className="flex shrink-0 flex-wrap items-center justify-between gap-2 border bg-muted/30 px-3 py-2 text-xs">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-muted-foreground">
          <span>Showing {pageJobs.length} of {totalCount.toLocaleString()} jobs</span>
          <span>Filtered revenue: <strong className="font-mono text-foreground">{formatOmaniRial(filteredRevenue)}</strong></span>
          <span>Pending: <strong className="text-foreground">{pendingCount}</strong></span>
          <span>Invoiced: <strong className="text-foreground">{invoicedCount}</strong></span>
        </div>
        <div className="flex items-center gap-1.5">
          <Button variant="outline" size="sm" className="h-7 px-2" disabled={page <= 1 || isLoading} onClick={() => setPage((value) => value - 1)}>Prev</Button>
          <span className="whitespace-nowrap">Page</span>
          <Input aria-label="Jump to page" className="h-7 w-14 px-1 text-center tabular-nums" inputMode="numeric" value={jumpPage} onChange={(event) => setJumpPage(event.target.value)} onKeyDown={(event) => {
            if (event.key === "Enter") {
              const nextPage = Number(jumpPage);
              if (Number.isInteger(nextPage) && nextPage >= 1 && nextPage <= totalPages) setPage(nextPage);
              setJumpPage("");
            }
          }} />
          <span className="whitespace-nowrap">of {totalPages}</span>
          <Button variant="outline" size="sm" className="h-7 px-2" disabled={page >= totalPages || isLoading} onClick={() => setPage((value) => value + 1)}>Next</Button>
        </div>
      </footer>
      <JobDetails
        isOpen={fullDetailsJob !== null}
        onClose={() => setFullDetailsJob(null)}
        job={fullDetailsJob}
        isEditMode={fullDetailsEditMode}
        onJobUpdated={() => {
          void refresh();
        }}
      />
    </div>
  );
}
