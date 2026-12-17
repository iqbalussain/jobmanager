import { memo, useState, lazy, Suspense, useEffect, useLayoutEffect, useCallback, useMemo, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useDexieJobs } from "@/hooks/useDexieJobs";
import { useAuth } from "@/hooks/useAuth";
import { getProfileRole } from "@/data/profiles";
import { CreateJobOrderDialog } from "@/features/jobs/CreateJobOrderDialog";
import { useJobActions } from "@/hooks/useJobActions";
import type { DashboardJob as Job, JobStatus } from "@/types/jobOrder";
import { transformDexieJobOrder } from "@/utils/jobOrderTransforms";
import { CommandPalette } from "@/components/command/CommandPalette";
import { QuickInvoiceWidget } from "@/features/invoicing/QuickInvoiceWidget";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { AppShell } from "@/components/shell/AppShell";
import { JobDetailsPanel } from "@/components/shell/JobDetailsPanel";
import { JobDetailsModal } from "@/features/jobs/JobDetailsModal";
import { BackOfficeWorkspace } from "@/features/admin/BackOfficeWorkspace";
import { EnterStagger } from "@/components/shell/EnterStagger";
import { JobFlowMark } from "@/components/brand/JobFlowMark";
import { BrandLoader } from "@/components/shell/BrandLoader";
import { useTabShortcuts } from "@/components/shell/useTabShortcuts";
import { adminModalForView, VIEW_META, pathToView, type AdminModalId, type ViewId } from "@/components/shell/navItems";
import { useTabs, tabUrl, type AppTab } from "@/hooks/useTabs";
import Unauthorized from "./Unauthorized";
import { subscribeToJobOrderChanges } from "@/data/realtime";
import { NewJobNotificationPopup } from "@/components/motion/NewJobNotificationPopup";
import { SeasonalOverlayLayer } from "@/components/motion/SeasonalOverlayLayer";
import { WinterSnowCanvas } from "@/components/motion/WinterSnowCanvas";

// Lazy loaded components for performance
const ModernDashboard = lazy(() => import("@/features/dashboard/ModernDashboard").then(m => ({ default: m.ModernDashboard })));
const SettingsView = lazy(() => import("@/features/settings/SettingsView").then(m => ({ default: m.SettingsView })));
const AdminJobManagement = lazy(() => import("@/features/admin/AdminJobManagement").then(m => ({ default: m.AdminJobManagement })));
const AdminManagement = lazy(() => import("@/features/admin/AdminManagement").then(m => ({ default: m.AdminManagement })));
const JobsWorkspace = lazy(() => import("@/features/jobs/JobsWorkspace").then(m => ({ default: m.JobsWorkspace })));
const InvoiceWorkspace = lazy(() => import("@/features/invoicing/InvoiceWorkspace").then(m => ({ default: m.InvoiceWorkspace })));
const UserProfilePage = lazy(() => import("@/features/settings/UserProfile").then(m => ({ default: m.UserProfile })));
const ReportsPage = lazy(() => import("@/features/reports/ReportsPage").then(m => ({ default: m.ReportsPage })));
const ApprovedJobsList = lazy(() => import("@/features/jobs/approved/ApprovedJobsList").then(m => ({ default: m.ApprovedJobsList })));
const UserAccessManagement = lazy(() => import("@/features/admin/UserAccessManagement").then(m => ({ default: m.default })));
const RecapStoryModal = lazy(() => import("@/features/recap/RecapStoryModal").then(m => ({ default: m.RecapStoryModal })));

export type { DashboardJob as Job, JobStatus } from "@/types/jobOrder";

/** Content placeholder: no layout shift when a tab opens. */
const PageSkeleton = () => (
  <div role="status" aria-label="Loading" className="loading-screen min-h-full space-y-4 p-4 md:p-6">
    <div className="flex items-center gap-2">
      <JobFlowMark className="h-8 w-8" />
      <span className="text-sm font-semibold">JobFlow</span>
      <span className="ms-auto text-xs text-muted-foreground">Preparing your workspace…</span>
    </div>
    <Skeleton className="h-28 w-full rounded-3xl" />
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-28 rounded-2xl" />)}</div>
    <Skeleton className="h-64 w-full rounded-2xl" />
  </div>
);

interface WorkspaceTabProps {
  tab: AppTab;
  active: boolean;
  jobs: Job[];
  isLoading: boolean;
  isSyncing: boolean;
  userRole: string;
  onViewChange: (view: string) => void;
  onOpenJob: (job: Pick<Job, "id" | "jobOrderNumber">) => void;
  onQuickInvoice: (jobId?: string | null) => void;
  onOpenAdminModal: (modal: AdminModalId) => void;
  onStatusUpdate: (jobId: string, status: JobStatus) => Promise<void>;
  onRefresh: () => Promise<void>;
  onClose: (id: string) => void;
}

const WorkspaceTabContent = memo(function WorkspaceTabContent({
  tab, active, jobs, isLoading, isSyncing, userRole,
  onViewChange, onOpenJob, onQuickInvoice, onStatusUpdate, onRefresh, onClose, onOpenAdminModal,
}: WorkspaceTabProps) {
  if (tab.kind === "job") {
    const job = jobs.find((item) => item.id === tab.jobId) ?? null;
    return <JobDetailsPanel job={job} loading={isLoading} isActive={active} onClose={() => onClose(tab.id)} />;
  }

  if (isLoading) return <PageSkeleton />;

  switch (tab.view) {
    case "dashboard":
      return <ModernDashboard
        jobs={jobs}
        isActive={active}
        onViewChange={onViewChange}
        onOpenJob={onOpenJob}
        quickWidget={<QuickInvoiceWidget jobs={jobs} isAdmin={userRole === "admin"} onSaved={onRefresh} />}
      />;
    case "jobs":
      return <JobsWorkspace jobs={jobs} loading={isLoading} onOpenJob={onOpenJob} />;
    case "invoices":
      return <InvoiceWorkspace jobs={jobs} onOpenJob={onOpenJob} onQuickInvoice={onQuickInvoice} />;
    case "profile":
      return <UserProfilePage />;
    case "approved-jobs":
      return <ApprovedJobsList jobs={jobs} onStatusUpdate={onStatusUpdate} isSyncing={isSyncing} isLoading={isLoading} onRefresh={onRefresh} isActive={active} />;
    case "settings":
      return null;
    case "admin":
      return <AdminJobManagement onStatusUpdate={onStatusUpdate} />;
    case "admin-management":
      return null;
    case "reports":
      return (
        <BackOfficeWorkspace currentView={tab.view} userRole={userRole} onNavigate={onViewChange} onOpenAdminModal={onOpenAdminModal}>
          <ReportsPage />
        </BackOfficeWorkspace>
      );
    case "user-access":
      return null;
    default:
      return <ModernDashboard jobs={jobs} isActive={active} onViewChange={onViewChange} onOpenJob={onOpenJob} />;
  }
});

const Index = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const jobParam = new URLSearchParams(location.search).get("job");
  const currentView: ViewId = pathToView(location.pathname);

  const [userRole, setUserRole] = useState<string>("employee");
  const [userRoleLoading, setUserRoleLoading] = useState(true);
  const [isCreateJobOpen, setIsCreateJobOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [modalJobId, setModalJobId] = useState<string | null>(null);
  const [recapOpen, setRecapOpen] = useState(false);
  const [invoiceSheetOpen, setInvoiceSheetOpen] = useState(false);
  const [invoiceJobId, setInvoiceJobId] = useState<string | null>(null);
  const [activeAdminModal, setActiveAdminModal] = useState<AdminModalId | null>(null);
  const [newJobAlert, setNewJobAlert] = useState<{
    id: string;
    jobOrderNumber: string;
    customerName: string;
    summary?: string;
  } | null>(null);
  const notifiedJobIdsRef = useRef<Set<string>>(new Set());
  const { user } = useAuth();
  const userId = user?.id;

  const { tabs, activeId, activeTab, openView, openJob, activate, close, closeOthers, togglePin, reorder, syncJobTitles } = useTabs(userId);
  const [mountedTabIds, setMountedTabIds] = useState<Set<string>>(() => new Set());

  // Use Dexie for offline-first job data
  // Pass true for returnAllJobs to get all jobs for dashboard stats
  const { jobs: dexieJobs, isLoading, isSyncing, syncError, refresh } = useDexieJobs({}, 1, 50, true);
  const { setJobStatus } = useJobActions();

  const restrictedRoles: Partial<Record<ViewId, string[]>> = {
    admin: ["admin", "manager"],
    "admin-management": ["admin", "manager"],
    "user-access": ["admin"],
    reports: ["admin", "manager", "salesman"],
  };

  // Fetch role on load
  useEffect(() => {
    const fetchUserRole = async () => {
      if (!userId) {
        setUserRoleLoading(false);
        return;
      }
      try {
        const role = await getProfileRole(userId);
        if (role) setUserRole(role);
      } catch {
        setUserRole("employee");
      } finally {
        setUserRoleLoading(false);
      }
    };
    setUserRoleLoading(true);
    fetchUserRole();
  }, [userId]);

  const transformedJobs: Job[] = useMemo(
    () => (dexieJobs || []).map(transformDexieJobOrder),
    [dexieJobs],
  );

  // The URL is the source of truth: make sure a tab exists for whatever the URL shows.
  useLayoutEffect(() => {
    if (jobParam) openJob(jobParam);
    else if (location.pathname === "/recap") {
      setRecapOpen(true);
      const tab = tabs.find((item) => item.id === activeId) ?? tabs[0];
      if (tab) navigate(tabUrl(tab), { replace: true });
    } else {
      const modal = adminModalForView(currentView);
      if (modal) {
        if (userRoleLoading) return;
        const modalRoles: Partial<Record<AdminModalId, string[]>> = {
          "user-management": ["admin", "manager"],
          "access-control": ["admin"],
        };
        if (!modalRoles[modal] || modalRoles[modal]?.includes(userRole)) setActiveAdminModal(modal);
        else setActiveAdminModal(null);
        const tab = tabs.find((item) => item.id === activeId) ?? tabs[0];
        if (tab) navigate(tabUrl(tab), { replace: true });
      } else {
        openView(currentView);
      }
    }
  }, [jobParam, location.pathname, currentView, openJob, openView, userRoleLoading, userRole, tabs, activeId, navigate]);

  useLayoutEffect(() => {
    setMountedTabIds((current) => new Set(current).add(`${userId ?? "anon"}:${activeId}`));
  }, [userId, activeId]);

  // Give job tabs their job order number once the cache has loaded.
  useEffect(() => {
    if (dexieJobs?.length) syncJobTitles(dexieJobs.map((j) => ({ id: j.id, jobOrderNumber: j.job_order_number })));
  }, [dexieJobs, syncJobTitles]);

  const locationRef = useRef(location);
  locationRef.current = location;
  const go = useCallback((url: string) => {
    if (url !== locationRef.current.pathname + locationRef.current.search) navigate(url);
  }, [navigate]);

  const openQuickInvoice = useCallback((jobId?: string | null) => {
    setInvoiceJobId(jobId ?? null);
    setInvoiceSheetOpen(true);
  }, []);

  const handleStatusUpdate = useCallback(async (jobId: string, status: JobStatus) => {
    await setJobStatus(jobId, status);
  }, [setJobStatus]);

  // One click opens the centered popup; the current page stays mounted behind it.
  const handleViewJob = useCallback((job: Pick<Job, "id" | "jobOrderNumber">) => {
    setModalJobId(job.id);
  }, []);

  const handleOpenJobInTab = useCallback((job: Pick<Job, "id" | "jobOrderNumber">) => {
    openJob(job.id, job.jobOrderNumber);
    go(`${VIEW_META.dashboard.path}?job=${encodeURIComponent(job.id)}`);
  }, [openJob, go]);

  useEffect(() => {
    if (!userId) return;
    const storageKey = `jobflow:notified-jobs:${userId}`;
    try {
      const saved = JSON.parse(sessionStorage.getItem(storageKey) || "[]") as string[];
      saved.forEach((id) => notifiedJobIdsRef.current.add(id));
    } catch { /* ignore storage errors */ }

    const unsubscribe = subscribeToJobOrderChanges(userId, (payload) => {
      if (payload.eventType !== "INSERT" || !payload.new) return;
      const rec = payload.new;
      if (!rec.id || notifiedJobIdsRef.current.has(rec.id)) return;
      notifiedJobIdsRef.current.add(rec.id);
      try {
        sessionStorage.setItem(storageKey, JSON.stringify([...notifiedJobIdsRef.current].slice(-50)));
      } catch { /* ignore storage errors */ }

      setNewJobAlert({
        id: rec.id,
        jobOrderNumber: rec.job_order_number || rec.id.slice(0, 8),
        customerName: rec.customer || "Customer",
        summary: rec.job_title || rec.description || undefined,
      });
    });

    return () => unsubscribe();
  }, [userId]);

  const handleViewChange = useCallback((view: string) => {
    const modal = adminModalForView(view);
    if (modal) {
      setActiveAdminModal(modal);
      return;
    }
    if (view === "create") {
      setIsCreateJobOpen(true);
      return;
    }
    const target = (view in VIEW_META ? view : "dashboard") as ViewId;
    openView(target);
    go(VIEW_META[target].path);
  }, [openView, go]);

  const activateTab = useCallback((tab: AppTab) => {
    activate(tab.id);
    go(tabUrl(tab));
  }, [activate, go]);

  const closeTab = useCallback((id: string) => {
    go(tabUrl(close(id)));
  }, [close, go]);

  const closeOtherTabs = useCallback((id: string) => {
    go(tabUrl(closeOthers(id)));
  }, [closeOthers, go]);

  useTabShortcuts({
    onNew: useCallback(() => setPaletteOpen(true), []),
    onCloseActive: useCallback(() => closeTab(activeId), [closeTab, activeId]),
    onJump: useCallback((index: number) => { const tab = tabs[index]; if (tab) activateTab(tab); }, [tabs, activateTab]),
    onNewJob: useCallback(() => setIsCreateJobOpen(true), []),
    onGo: handleViewChange,
  });

  const effectiveView: ViewId = activeTab.kind === "job" ? "dashboard" : activeTab.view ?? currentView;
  const requiredRoles = restrictedRoles[effectiveView];
  if (userRoleLoading || (isLoading && dexieJobs.length === 0)) {
    return <BrandLoader message={userRoleLoading ? "Loading your profile…" : "Loading your jobs…"} />;
  }
  if (requiredRoles && !requiredRoles.includes(userRole)) {
    return <Unauthorized />;
  }

  return (
    <>
      <a
        href="#main"
        onClick={(event) => {
          if (import.meta.env.MODE === "desktop") {
            event.preventDefault();
            document.getElementById("main")?.focus();
          }
        }}
        className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-2 focus:z-[60] focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 focus:text-primary-foreground"
      >
        Skip to content
      </a>
      <AppShell
        currentView={currentView}
        userRole={userRole}
        tabs={tabs}
        activeId={activeId}
        onNavigate={handleViewChange}
        onOpenAdminModal={setActiveAdminModal}
        onOpenPalette={() => setPaletteOpen(true)}
        onQuickInvoice={() => openQuickInvoice()}
        onOpenRecap={() => setRecapOpen(true)}
        onActivateTab={activateTab}
        onCloseTab={closeTab}
        onCloseOthers={closeOtherTabs}
        onTogglePin={togglePin}
        onReorder={reorder}
      >
        {tabs.map((tab) => {
          const active = tab.id === activeId;
          if (!active && !mountedTabIds.has(`${userId ?? "anon"}:${tab.id}`)) return null;
          const fillsViewport = tab.kind === "view" && (tab.view === "jobs" || tab.view === "approved-jobs");
          return (
            <div
              key={tab.id}
              hidden={!active}
              aria-hidden={!active}
              className={active ? "flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden" : "hidden"}
            >
              {(isSyncing || syncError) && (
                <div role="status" className={`px-4 py-2 text-sm ${syncError ? "bg-destructive/10 text-destructive" : "bg-muted text-muted-foreground"}`}>
                  {syncError ? `Data sync failed: ${syncError}. Retry with Refresh.` : "Synchronizing the latest job data..."}
                </div>
              )}
              <div className={`flex min-h-0 flex-1 flex-col ${fillsViewport || tab.view === "reports" ? "overflow-hidden" : "overflow-y-auto"}`}>
                <Suspense fallback={<PageSkeleton />}>
                  <EnterStagger className="flex min-h-0 flex-1 flex-col">
                    <WorkspaceTabContent
                      tab={tab}
                      active={active}
                      jobs={transformedJobs}
                      isLoading={isLoading}
                      isSyncing={isSyncing}
                      userRole={userRole}
                      onViewChange={handleViewChange}
                      onOpenJob={handleViewJob}
                      onQuickInvoice={openQuickInvoice}
                      onStatusUpdate={handleStatusUpdate}
                      onRefresh={refresh}
                      onClose={closeTab}
                      onOpenAdminModal={setActiveAdminModal}
                    />
                  </EnterStagger>
                </Suspense>
              </div>
            </div>
          );
        })}
      </AppShell>

      <Dialog open={activeAdminModal !== null} onOpenChange={(open) => { if (!open) setActiveAdminModal(null); }}>
        <DialogContent className="admin-modal-light h-[85vh] w-[92vw] max-w-5xl flex flex-col overflow-hidden p-0">
          <DialogHeader className="shrink-0 border-b px-6 py-4 pe-12">
            <DialogTitle>
              {activeAdminModal === "user-management" ? "User management" : activeAdminModal === "access-control" ? "Access control" : "Settings"}
            </DialogTitle>
            <DialogDescription>Configure administration options and return to your active workspace when finished.</DialogDescription>
          </DialogHeader>
          <div className="min-h-0 flex-1 overflow-y-auto">
            <Suspense fallback={<PageSkeleton />}>
              {activeAdminModal === "user-management" && <AdminManagement />}
              {activeAdminModal === "access-control" && <UserAccessManagement />}
              {activeAdminModal === "settings" && <SettingsView />}
            </Suspense>
          </div>
        </DialogContent>
      </Dialog>

      <JobDetailsModal
        jobId={modalJobId}
        jobs={transformedJobs}
        loading={isLoading}
        onClose={() => setModalJobId(null)}
        onOpenInTab={handleOpenJobInTab}
      />

      <CommandPalette
        open={paletteOpen}
        onOpenChange={setPaletteOpen}
        jobs={transformedJobs}
        tabs={tabs}
        activeId={activeTab.id}
        userRole={userRole}
        onNavigate={handleViewChange}
        onOpenJob={handleViewJob}
        onQuickInvoice={(job) => openQuickInvoice(job?.id)}
        onOpenRecap={() => setRecapOpen(true)}
        onActivateTab={activateTab}
        onCloseActiveTab={() => closeTab(activeId)}
      />
      {recapOpen && (
        <Suspense fallback={null}>
          <RecapStoryModal
            open={recapOpen}
            onClose={() => setRecapOpen(false)}
            dexieJobs={dexieJobs || []}
            currentUserId={userId ?? ""}
            currentUserRole={userRole}
            currentUserName={user?.user_metadata?.full_name || user?.email?.split("@")[0] || "Team Member"}
            onOpenJob={(job) => {
              setRecapOpen(false);
              handleViewJob(job);
            }}
          />
        </Suspense>
      )}
      <Sheet open={invoiceSheetOpen} onOpenChange={setInvoiceSheetOpen}>
        <SheetContent side="bottom" className="mx-auto max-h-[85dvh] max-w-4xl overflow-y-auto rounded-t-3xl">
          <SheetHeader><SheetTitle>Update invoice no. & value</SheetTitle></SheetHeader>
          <div className="mt-4">
            <QuickInvoiceWidget jobs={transformedJobs} isAdmin={userRole === "admin"} initialJobId={invoiceJobId} onSaved={refresh} />
          </div>
        </SheetContent>
      </Sheet>

      {/* Create Job Order Dialog */}
      <CreateJobOrderDialog
        open={isCreateJobOpen}
        onOpenChange={setIsCreateJobOpen}
      />

      <SeasonalOverlayLayer>
        <WinterSnowCanvas
          density={54}
          flakeColor="rgba(255, 255, 255, 0.92)"
          flakeShadow="rgba(124, 58, 237, 0.24)"
          className="h-full w-full"
        />
      </SeasonalOverlayLayer>

      {newJobAlert && (
        <NewJobNotificationPopup
          jobId={newJobAlert.id}
          jobOrderNumber={newJobAlert.jobOrderNumber}
          customerName={newJobAlert.customerName}
          summary={newJobAlert.summary}
          onOpen={(id) => {
            handleViewJob({ id, jobOrderNumber: newJobAlert.jobOrderNumber });
            setNewJobAlert(null);
          }}
          onDismiss={() => setNewJobAlert(null)}
        />
      )}
    </>
  );
};

export default Index;
