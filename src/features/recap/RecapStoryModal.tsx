import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Award,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Crown,
  Download,
  ExternalLink,
  FileDown,
  Flame,
  Heart,
  Mountain,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  X,
  Zap,
} from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import type { DexieJobOrder } from "@/lib/dexieDb";
import { gsap, useGSAP, useMotionOK, MOTION_EASE } from "@/lib/motion";
import { triggerElementSparkle } from "@/components/motion/SparkleBurstLayer";
import { formatOmaniRial } from "@/utils/currency";
import type { Job } from "@/pages/Index";
import {
  buildRecapTargetOptions,
  canViewTeamRecap,
  computeRecapStats,
  RECAP_YEAR,
  roleDisplayLabel,
} from "./recapEngine";
import { RecapSoundtrack } from "./recapAudio";
import { exportShareCardPdf, exportShareCardPng } from "./recapExport";
import { RecapShareCard } from "./RecapShareCard";
import type { RecapAward, RecapJobHighlight, RecapStats } from "./types";

const SLIDE_DURATION_MS = 6500;
const MONTH_SHORT = ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"];

interface RecapStoryModalProps {
  open: boolean;
  onClose: () => void;
  dexieJobs: DexieJobOrder[];
  currentUserId: string;
  currentUserRole: string;
  currentUserName: string;
  onOpenJob: (job: Pick<Job, "id" | "jobOrderNumber">) => void;
}

const SLIDE_BACKGROUNDS = [
  "radial-gradient(circle at 20% 18%, rgba(124,58,237,0.45), transparent 52%), radial-gradient(circle at 82% 82%, rgba(245,158,11,0.28), transparent 50%)",
  "radial-gradient(circle at 80% 15%, rgba(16,185,129,0.38), transparent 50%), radial-gradient(circle at 18% 85%, rgba(59,130,246,0.3), transparent 52%)",
  "radial-gradient(circle at 22% 20%, rgba(245,158,11,0.42), transparent 50%), radial-gradient(circle at 80% 80%, rgba(239,68,68,0.28), transparent 52%)",
  "radial-gradient(circle at 78% 20%, rgba(139,92,246,0.42), transparent 50%), radial-gradient(circle at 18% 80%, rgba(14,165,233,0.3), transparent 52%)",
  "radial-gradient(circle at 20% 25%, rgba(236,72,153,0.36), transparent 50%), radial-gradient(circle at 82% 78%, rgba(99,102,241,0.35), transparent 52%)",
  "radial-gradient(circle at 50% 18%, rgba(251,191,36,0.4), transparent 55%), radial-gradient(circle at 82% 84%, rgba(124,58,237,0.42), transparent 50%)",
];

function AwardIcon({ icon, className }: { icon: RecapAward["icon"]; className?: string }) {
  switch (icon) {
    case "zap":
      return <Zap className={className} aria-hidden />;
    case "trophy":
      return <Trophy className={className} aria-hidden />;
    case "shield":
      return <ShieldCheck className={className} aria-hidden />;
    case "mountain":
      return <Mountain className={className} aria-hidden />;
    case "heart":
      return <Heart className={className} aria-hidden />;
    case "crown":
      return <Crown className={className} aria-hidden />;
    default:
      return <Sparkles className={className} aria-hidden />;
  }
}

function CountUpMetric({ value, suffix = "", className = "" }: { value: number; suffix?: string; className?: string }) {
  const numRef = useRef<HTMLSpanElement>(null);
  const ok = useMotionOK();

  useGSAP(
    () => {
      const el = numRef.current;
      if (!el) return;
      if (!ok.current) {
        el.textContent = `${value.toLocaleString()}${suffix}`;
        return;
      }
      const state = { v: 0 };
      gsap.to(state, {
        v: value,
        duration: 0.85,
        ease: "power2.out",
        onUpdate: () => {
          el.textContent = `${Math.round(state.v).toLocaleString()}${suffix}`;
        },
      });
    },
    { dependencies: [value, suffix] },
  );

  return (
    <span ref={numRef} className={className}>
      {value.toLocaleString()}
      {suffix}
    </span>
  );
}

function JobHighlightCard({
  job,
  badge,
  accentClass,
  onInspect,
}: {
  job: RecapJobHighlight;
  badge: string;
  accentClass: string;
  onInspect: (job: RecapJobHighlight) => void;
}) {
  return (
    <div className="recap-anim rounded-2xl border border-white/15 bg-white/[0.06] p-4 backdrop-blur-md">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${accentClass}`}>{badge}</span>
        <span className="font-mono text-xs text-white/75">#{job.jobOrderNumber}</span>
      </div>
      <h4 className="mt-3 line-clamp-2 text-lg font-bold text-white">{job.title}</h4>
      <p className="mt-1 truncate text-sm text-white/75">{job.customer}</p>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3">
        <div className="flex flex-wrap items-center gap-4 text-xs text-white/75">
          <span className="inline-flex items-center gap-1.5 font-semibold text-white">
            <Clock className="h-3.5 w-3.5 text-amber-300" aria-hidden />
            {job.durationLabel}
          </span>
          {job.totalValue > 0 && (
            <span className="tabular-nums text-emerald-300">{formatOmaniRial(job.totalValue)}</span>
          )}
          <span className="capitalize text-white/60">{job.branch}</span>
        </div>
        <Button
          type="button"
          size="sm"
          variant="secondary"
          className="h-7 gap-1.5 bg-white/15 text-xs text-white hover:bg-white/25"
          onClick={(e) => {
            e.stopPropagation();
            onInspect(job);
          }}
        >
          Inspect job <ExternalLink className="h-3 w-3" aria-hidden />
        </Button>
      </div>
    </div>
  );
}

function SlideContent({
  slideIndex,
  stats,
  onInspectJob,
  shareCardRef,
  exporting,
  onDownloadPng,
  onDownloadPdf,
  onReplay,
}: {
  slideIndex: number;
  stats: RecapStats;
  onInspectJob: (job: RecapJobHighlight) => void;
  shareCardRef: React.RefObject<HTMLDivElement>;
  exporting: "png" | "pdf" | null;
  onDownloadPng: () => void;
  onDownloadPdf: () => void;
  onReplay: () => void;
}) {
  const displayName =
    stats.target.deckRole === "company"
      ? "JobFlow Studio"
      : stats.target.label.replace(/\s*\(You\)$/, "");

  if (stats.totalJobs === 0) {
    return (
      <div className="flex h-full flex-col items-center justify-center text-center">
        <div className="recap-anim flex h-16 w-16 items-center justify-center rounded-2xl border border-white/15 bg-white/10">
          <Sparkles className="h-8 w-8 text-amber-300" aria-hidden />
        </div>
        <p className="recap-anim mt-4 text-xs font-semibold uppercase tracking-[0.2em] text-amber-300">
          {RECAP_YEAR} Recap · {roleDisplayLabel(stats.target.deckRole)}
        </p>
        <h2 className="recap-anim mt-2 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
          {displayName}
        </h2>
        <p className="recap-anim mt-3 max-w-md text-sm leading-relaxed text-white/75">
          {stats.captions.intro}
        </p>
        {stats.target.deckRole !== "company" && (
          <p className="recap-anim mt-4 rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-xs text-white/65">
            Tip: Managers and Admins can switch to Company-Wide or any team member from the top selector.
          </p>
        )}
      </div>
    );
  }

  switch (slideIndex) {
    case 0:
      return (
        <div className="flex h-full flex-col justify-center">
          <div className="recap-anim inline-flex w-fit items-center gap-2 rounded-full border border-amber-300/30 bg-amber-400/15 px-3 py-1 text-xs font-semibold text-amber-200">
            <Sparkles className="h-3.5 w-3.5" aria-hidden />
            {RECAP_YEAR} YEAR IN REVIEW · {roleDisplayLabel(stats.target.deckRole).toUpperCase()}
          </div>
          <h2 className="recap-anim mt-4 text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
            {displayName}
          </h2>
          <p className="recap-anim mt-3 max-w-lg text-base leading-relaxed text-white/80">
            {stats.captions.intro}
          </p>
          <div className="recap-anim mt-8 grid grid-cols-3 gap-3">
            <div className="rounded-2xl border border-white/15 bg-white/[0.06] p-4">
              <p className="text-xs text-white/65">Total 2026 Jobs</p>
              <CountUpMetric value={stats.totalJobs} className="mt-1 block text-2xl font-extrabold tabular-nums text-white sm:text-3xl" />
            </div>
            <div className="rounded-2xl border border-white/15 bg-white/[0.06] p-4">
              <p className="text-xs text-white/65">Completed</p>
              <CountUpMetric value={stats.completedCount} className="mt-1 block text-2xl font-extrabold tabular-nums text-emerald-300 sm:text-3xl" />
            </div>
            <div className="rounded-2xl border border-white/15 bg-white/[0.06] p-4">
              <p className="text-xs text-white/65">Avg Turnaround</p>
              <span className="mt-1 block truncate text-xl font-extrabold tabular-nums text-amber-300 sm:text-2xl">
                {stats.avgTurnaroundLabel}
              </span>
            </div>
          </div>
        </div>
      );

    case 1: {
      const maxMonth = Math.max(1, ...stats.monthlyCounts);
      return (
        <div className="flex h-full flex-col justify-center">
          <p className="recap-anim text-xs font-semibold uppercase tracking-[0.18em] text-emerald-300">
            Completed vs. Pending
          </p>
          <h2 className="recap-anim mt-2 text-2xl font-extrabold tracking-tight text-white sm:text-4xl">
            <CountUpMetric value={stats.completedCount} /> finished ·{" "}
            <span className="text-amber-300"><CountUpMetric value={stats.pendingCount} /> active</span>
          </h2>
          <p className="recap-anim mt-2 text-sm text-white/80">{stats.captions.volume}</p>

          <div className="recap-anim mt-5 rounded-2xl border border-white/15 bg-white/[0.06] p-4">
            <div className="flex items-center justify-between text-xs text-white/75">
              <span>Completion rate</span>
              <span className="font-bold text-emerald-300">{stats.completionRate}%</span>
            </div>
            <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-teal-300 transition-all duration-700"
                style={{ width: `${stats.completionRate}%` }}
              />
            </div>
            <p className="mt-2.5 text-xs text-white/70">{stats.paceSummary}</p>
          </div>

          <div className="recap-anim mt-4 rounded-2xl border border-white/15 bg-white/[0.05] p-4">
            <div className="mb-3 flex items-center justify-between text-xs">
              <span className="font-medium text-white/75">2026 Monthly Cadence</span>
              {stats.busiestMonth && (
                <span className="rounded-full bg-emerald-400/20 px-2 py-0.5 font-semibold text-emerald-200">
                  Peak: {stats.busiestMonth.label} ({stats.busiestMonth.count})
                </span>
              )}
            </div>
            <div className="flex h-24 items-end gap-1.5">
              {stats.monthlyCounts.map((count, idx) => {
                const heightPct = count === 0 ? 6 : Math.max(16, Math.round((count / maxMonth) * 100));
                const isPeak = stats.busiestMonth?.index === idx;
                return (
                  <div key={MONTH_SHORT[idx]} className="flex flex-1 flex-col items-center gap-1">
                    <div className="flex h-20 w-full items-end">
                      <div
                        title={`${MONTH_SHORT[idx]}: ${count}`}
                        className={`w-full rounded-t-md transition-all duration-500 ${
                          isPeak
                            ? "bg-gradient-to-t from-emerald-400 to-amber-300"
                            : count > 0
                              ? "bg-white/35"
                              : "bg-white/10"
                        }`}
                        style={{ height: `${heightPct}%` }}
                      />
                    </div>
                    <span className="text-[10px] text-white/60">{MONTH_SHORT[idx]}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      );
    }

    case 2:
      return (
        <div className="flex h-full flex-col justify-center">
          <div className="recap-anim inline-flex w-fit items-center gap-1.5 rounded-full bg-amber-400/20 px-3 py-1 text-xs font-semibold text-amber-200">
            <Zap className="h-3.5 w-3.5" aria-hidden /> FASTEST TURNAROUND
          </div>
          <h2 className="recap-anim mt-3 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            {stats.fastestJob ? stats.fastestJob.durationLabel : "Speed Benchmark"}
          </h2>
          <p className="recap-anim mt-2 mb-5 text-sm leading-relaxed text-white/80">{stats.captions.speed}</p>
          {stats.fastestJob ? (
            <JobHighlightCard
              job={stats.fastestJob}
              badge="Lightning Sprint"
              accentClass="bg-amber-400/20 text-amber-200"
              onInspect={onInspectJob}
            />
          ) : (
            <div className="recap-anim rounded-2xl border border-dashed border-white/20 p-6 text-center text-sm text-white/70">
              Finish any active 2026 job to record your fastest turnaround time.
            </div>
          )}
        </div>
      );

    case 3:
      return (
        <div className="flex h-full flex-col justify-center">
          <div className="recap-anim inline-flex w-fit items-center gap-1.5 rounded-full bg-violet-400/20 px-3 py-1 text-xs font-semibold text-violet-200">
            <Mountain className="h-3.5 w-3.5" aria-hidden />
            {stats.longestIsOpenMilestone ? "DEEPEST ACTIVE MARATHON" : "LONGEST ENDURANCE WIN"}
          </div>
          <h2 className="recap-anim mt-3 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            {stats.longestJob ? stats.longestJob.durationLabel : "Major Milestone"}
          </h2>
          <p className="recap-anim mt-2 mb-5 text-sm leading-relaxed text-white/80">{stats.captions.milestone}</p>
          {stats.longestJob ? (
            <JobHighlightCard
              job={stats.longestJob}
              badge={stats.longestIsOpenMilestone ? "Deepest Brief" : "Marathon Milestone"}
              accentClass="bg-violet-400/20 text-violet-200"
              onInspect={onInspectJob}
            />
          ) : (
            <div className="recap-anim rounded-2xl border border-dashed border-white/20 p-6 text-center text-sm text-white/70">
              No multi-day milestone recorded yet in 2026.
            </div>
          )}
        </div>
      );

    case 4: {
      const { spotlight, target } = stats;
      return (
        <div className="flex h-full flex-col justify-center">
          <p className="recap-anim text-xs font-semibold uppercase tracking-[0.18em] text-pink-300">
            {roleDisplayLabel(target.deckRole)} Spotlight
          </p>
          <h2 className="recap-anim mt-2 text-2xl font-extrabold tracking-tight text-white sm:text-4xl">
            Your Signature 2026 Impact
          </h2>
          <p className="recap-anim mt-2 mb-5 text-sm text-white/80">{stats.captions.roleSpotlight}</p>

          {target.deckRole === "designer" && (
            <div className="recap-anim grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-white/15 bg-white/[0.06] p-4">
                <p className="text-xs text-white/65">On-Time Delivery</p>
                <p className="mt-1 text-2xl font-bold text-emerald-300">
                  {spotlight.onTimeRate !== null ? `${spotlight.onTimeRate}%` : "—"}
                </p>
                <p className="mt-1 text-xs text-white/60">
                  {spotlight.dueTrackedCount > 0
                    ? `${spotlight.onTimeCount} of ${spotlight.dueTrackedCount} due dates hit`
                    : "No due dates tracked"}
                </p>
              </div>
              <div className="rounded-2xl border border-white/15 bg-white/[0.06] p-4">
                <p className="text-xs text-white/65">Clean Approvals</p>
                <p className="mt-1 text-2xl font-bold text-sky-300">{spotlight.zeroRejectionCount}</p>
                <p className="mt-1 text-xs text-white/60">Jobs with zero rejections</p>
              </div>
              {spotlight.fastestApprovalJob && (
                <div className="sm:col-span-2">
                  <JobHighlightCard
                    job={spotlight.fastestApprovalJob}
                    badge="Fastest Sign-Off"
                    accentClass="bg-emerald-400/20 text-emerald-200"
                    onInspect={onInspectJob}
                  />
                </div>
              )}
            </div>
          )}

          {target.deckRole === "salesman" && (
            <div className="recap-anim grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-white/15 bg-white/[0.06] p-4">
                <p className="text-xs text-white/65">Total 2026 Value</p>
                <p className="mt-1 text-2xl font-bold text-emerald-300">{formatOmaniRial(spotlight.totalRevenue)}</p>
                <p className="mt-1 text-xs text-white/60">Across non-cancelled 2026 orders</p>
              </div>
              <div className="rounded-2xl border border-white/15 bg-white/[0.06] p-4">
                <p className="text-xs text-white/65">Repeat Accounts</p>
                <p className="mt-1 text-2xl font-bold text-pink-300">{spotlight.repeatCustomersCount}</p>
                <p className="mt-1 truncate text-xs text-white/60">
                  {spotlight.topRepeatCustomer
                    ? `Top: ${spotlight.topRepeatCustomer.name} (${spotlight.topRepeatCustomer.count})`
                    : "Building repeat relationships"}
                </p>
              </div>
              {spotlight.highestValueJob && (
                <div className="sm:col-span-2">
                  <JobHighlightCard
                    job={spotlight.highestValueJob}
                    badge="Highest-Value Deal"
                    accentClass="bg-amber-400/20 text-amber-200"
                    onInspect={onInspectJob}
                  />
                </div>
              )}
            </div>
          )}

          {(target.deckRole === "admin" || target.deckRole === "company") && (
            <div className="recap-anim grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-white/15 bg-white/[0.06] p-4">
                <p className="text-xs text-white/65">Total Portfolio Value</p>
                <p className="mt-1 text-2xl font-bold text-emerald-300">{formatOmaniRial(spotlight.totalRevenue)}</p>
                <p className="mt-1 text-xs text-white/60">
                  {spotlight.totalApproved.toLocaleString()} approved · {spotlight.totalCoordinated.toLocaleString()} total
                </p>
              </div>
              <div className="rounded-2xl border border-white/15 bg-white/[0.06] p-4">
                <p className="text-xs text-white/65">Top Account &amp; Branch</p>
                <p className="mt-1 truncate text-lg font-bold text-white">
                  {spotlight.topCustomer ? spotlight.topCustomer.name : "—"}
                </p>
                <p className="mt-1 truncate text-xs text-white/60">
                  {spotlight.topBranch ? `${spotlight.topBranch.name} (${spotlight.topBranch.count} jobs)` : "All branches"}
                </p>
              </div>
              <div className="rounded-2xl border border-white/15 bg-white/[0.06] p-4">
                <p className="flex items-center gap-1.5 text-xs text-white/65">
                  <Flame className="h-3.5 w-3.5 text-amber-300" aria-hidden /> Top Designer
                </p>
                <p className="mt-1 truncate text-lg font-bold text-amber-200">
                  {spotlight.topDesigner ? spotlight.topDesigner.name : "—"}
                </p>
                <p className="text-xs text-white/60">
                  {spotlight.topDesigner ? `${spotlight.topDesigner.count} jobs assigned` : "No designer data"}
                </p>
              </div>
              <div className="rounded-2xl border border-white/15 bg-white/[0.06] p-4">
                <p className="flex items-center gap-1.5 text-xs text-white/65">
                  <Users className="h-3.5 w-3.5 text-sky-300" aria-hidden /> Top Salesman
                </p>
                <p className="mt-1 truncate text-lg font-bold text-sky-200">
                  {spotlight.topSalesman ? spotlight.topSalesman.name : "—"}
                </p>
                <p className="text-xs text-white/60">
                  {spotlight.topSalesman
                    ? `${spotlight.topSalesman.count} deals · ${formatOmaniRial(spotlight.topSalesman.value)}`
                    : "No salesman data"}
                </p>
              </div>
            </div>
          )}

          {target.deckRole === "contributor" && (
            <div className="recap-anim grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-white/15 bg-white/[0.06] p-4">
                <p className="text-xs text-white/65">Orders Initiated</p>
                <p className="mt-1 text-2xl font-bold text-sky-300">{spotlight.createdCount}</p>
                <p className="mt-1 text-xs text-white/60">Jobs you helped kick off</p>
              </div>
              <div className="rounded-2xl border border-white/15 bg-white/[0.06] p-4">
                <p className="text-xs text-white/65">Top Collaboration</p>
                <p className="mt-1 truncate text-lg font-bold text-white">
                  {spotlight.topCustomer ? spotlight.topCustomer.name : "—"}
                </p>
                <p className="mt-1 text-xs text-white/60">
                  {spotlight.onTimeRate !== null ? `${spotlight.onTimeRate}% on-time delivery` : "Consistent delivery"}
                </p>
              </div>
            </div>
          )}
        </div>
      );
    }

    default:
      return (
        <div className="flex h-full flex-col justify-center gap-4">
          <div className="recap-anim flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-amber-300">
                <Award className="h-3.5 w-3.5" aria-hidden /> Your 2026 Superlative Award
              </p>
              <h2 className="mt-1 flex items-center gap-2 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                <AwardIcon icon={stats.award.icon} className="h-7 w-7 text-amber-300" />
                {stats.award.title}
              </h2>
              <p className="mt-1 text-sm text-white/75">{stats.award.reason}</p>
            </div>
          </div>

          <div className="recap-anim">
            <RecapShareCard ref={shareCardRef} stats={stats} />
          </div>

          <div
            className="recap-anim flex flex-wrap items-center gap-2 pt-1"
            onClick={(e) => e.stopPropagation()}
          >
            <Button
              type="button"
              size="sm"
              onClick={onDownloadPng}
              disabled={exporting !== null}
              className="gap-1.5 bg-amber-400 text-slate-950 hover:bg-amber-300"
            >
              <Download className="h-4 w-4" aria-hidden />
              {exporting === "png" ? "Saving PNG…" : "Download PNG"}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={onDownloadPdf}
              disabled={exporting !== null}
              className="gap-1.5 bg-white/15 text-white hover:bg-white/25"
            >
              <FileDown className="h-4 w-4" aria-hidden />
              {exporting === "pdf" ? "Saving PDF…" : "Download PDF"}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={onReplay}
              className="ms-auto gap-1.5 text-white/80 hover:bg-white/10 hover:text-white"
            >
              <RotateCcw className="h-4 w-4" aria-hidden />
              Replay
            </Button>
          </div>
        </div>
      );
  }
}

export function RecapStoryModal({
  open,
  onClose,
  dexieJobs,
  currentUserId,
  currentUserRole,
  currentUserName,
  onOpenJob,
}: RecapStoryModalProps) {
  const { toast } = useToast();
  const options = useMemo(
    () => buildRecapTargetOptions(dexieJobs, currentUserId, currentUserRole, currentUserName),
    [dexieJobs, currentUserId, currentUserRole, currentUserName],
  );
  const canSwitch = canViewTeamRecap(currentUserRole) && options.length > 1;

  const [selectedId, setSelectedId] = useState<string>(() => options[0]?.id ?? "company");
  const [slideIndex, setSlideIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [soundOn, setSoundOn] = useState(false);
  const [pausedByInteraction, setPausedByInteraction] = useState(false);
  const [selectOpen, setSelectOpen] = useState(false);
  const [progress, setProgress] = useState(0);
  const [exporting, setExporting] = useState<"png" | "pdf" | null>(null);

  const stageRef = useRef<HTMLDivElement>(null);
  const shareCardRef = useRef<HTMLDivElement>(null);
  const soundtrackRef = useRef<RecapSoundtrack | null>(null);
  const motionOk = useMotionOK();

  const activeTarget = useMemo(
    () => options.find((opt) => opt.id === selectedId) ?? options[0],
    [options, selectedId],
  );

  const stats = useMemo(
    () => computeRecapStats(dexieJobs, activeTarget),
    [dexieJobs, activeTarget],
  );

  const totalSlides = stats.totalJobs === 0 ? 1 : 6;
  const safeSlideIndex = Math.min(slideIndex, totalSlides - 1);

  // Reset to slide 0 whenever modal opens
  useEffect(() => {
    if (open) {
      setSlideIndex(0);
      setProgress(0);
      setPlaying(true);
    } else {
      setSoundOn(false);
      soundtrackRef.current?.setEnabled(false);
    }
  }, [open]);

  // Clean up audio on unmount
  useEffect(() => {
    const synth = new RecapSoundtrack();
    soundtrackRef.current = synth;
    return () => {
      synth.dispose();
      soundtrackRef.current = null;
    };
  }, []);

  useEffect(() => {
    soundtrackRef.current?.setEnabled(open && soundOn);
  }, [open, soundOn]);

  // Subtle chime and award sparkle when entering slides
  useEffect(() => {
    if (!open || stats.totalJobs === 0) return;
    const isAward = safeSlideIndex === totalSlides - 1;
    soundtrackRef.current?.playSlideChime(isAward);
    if (isAward && motionOk.current && stageRef.current) {
      triggerElementSparkle(stageRef.current, "gold", 26);
    }
  }, [open, safeSlideIndex, totalSlides, stats.totalJobs, motionOk]);

  // GSAP slide entrance animation
  useGSAP(
    () => {
      if (!open || !stageRef.current) return;
      if (!motionOk.current) return;
      gsap.fromTo(
        ".recap-anim",
        { opacity: 0, y: 18 },
        { opacity: 1, y: 0, duration: 0.42, stagger: 0.07, ease: MOTION_EASE.out, clearProps: "opacity,transform" },
      );
    },
    { scope: stageRef, dependencies: [open, safeSlideIndex, activeTarget?.id] },
  );

  const goToSlide = useCallback(
    (nextIndex: number) => {
      const clamped = Math.max(0, Math.min(totalSlides - 1, nextIndex));
      setSlideIndex(clamped);
      setProgress(0);
    },
    [totalSlides],
  );

  const goNext = useCallback(() => {
    if (safeSlideIndex < totalSlides - 1) {
      goToSlide(safeSlideIndex + 1);
    } else {
      setPlaying(false);
      setProgress(100);
    }
  }, [safeSlideIndex, totalSlides, goToSlide]);

  const goPrev = useCallback(() => {
    if (safeSlideIndex > 0) {
      goToSlide(safeSlideIndex - 1);
    } else {
      setProgress(0);
    }
  }, [safeSlideIndex, goToSlide]);

  const handleReplay = useCallback(() => {
    setSlideIndex(0);
    setProgress(0);
    setPlaying(true);
  }, []);

  // Auto-advance timer (pauses on hover, dropdown open, manual pause, or final share slide)
  useEffect(() => {
    if (!open || !playing || pausedByInteraction || selectOpen || totalSlides <= 1) return;
    if (safeSlideIndex === totalSlides - 1) {
      setProgress(100);
      return;
    }

    let rafId = 0;
    const start = performance.now() - (progress / 100) * SLIDE_DURATION_MS;

    const tick = (now: number) => {
      const elapsed = now - start;
      const pct = Math.min(100, (elapsed / SLIDE_DURATION_MS) * 100);
      setProgress(pct);
      if (pct >= 100) {
        goNext();
        return;
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, playing, pausedByInteraction, selectOpen, safeSlideIndex, totalSlides]);

  // Keyboard navigation inside the open modal
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (selectOpen) return;
      if (e.key === "ArrowRight") {
        e.preventDefault();
        goNext();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        goPrev();
      } else if (e.key === " ") {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === "BUTTON" || tag === "INPUT" || tag === "SELECT") return;
        e.preventDefault();
        setPlaying((p) => !p);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, selectOpen, goNext, goPrev]);

  const handleStageTap = (e: React.MouseEvent<HTMLDivElement>) => {
    const targetEl = e.target as HTMLElement;
    if (targetEl.closest("button, a, select, [role='combobox'], [role='listbox']")) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = e.clientX - rect.left;
    if (relX < rect.width * 0.32) goPrev();
    else goNext();
  };

  const slug = activeTarget.label.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "recap";

  const handleDownloadPng = async () => {
    if (!shareCardRef.current) return;
    setExporting("png");
    try {
      await exportShareCardPng(shareCardRef.current, `jobflow-${RECAP_YEAR}-recap-${slug}.png`);
      toast({ title: "Recap saved", description: "Downloaded PNG share card." });
    } catch {
      toast({ title: "Export failed", description: "Could not render the recap image.", variant: "destructive" });
    } finally {
      setExporting(null);
    }
  };

  const handleDownloadPdf = async () => {
    if (!shareCardRef.current) return;
    setExporting("pdf");
    try {
      await exportShareCardPdf(shareCardRef.current, `jobflow-${RECAP_YEAR}-recap-${slug}.pdf`);
      toast({ title: "Recap saved", description: "Downloaded PDF share card." });
    } catch {
      toast({ title: "Export failed", description: "Could not generate the recap PDF.", variant: "destructive" });
    } finally {
      setExporting(null);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!next) onClose(); }}>
      <DialogContent
        className="max-w-none w-screen h-[100dvh] border-0 bg-[#070913]/95 p-0 text-white backdrop-blur-xl sm:rounded-none [&>button]:hidden"
        aria-describedby="recap-story-desc"
      >
        <DialogTitle className="sr-only">JobFlow {RECAP_YEAR} Recap</DialogTitle>
        <DialogDescription id="recap-story-desc" className="sr-only">
          Interactive {RECAP_YEAR} recap story player for {activeTarget.label}.
        </DialogDescription>

        <div
          className="relative mx-auto flex h-full w-full max-w-3xl flex-col px-3 py-3 sm:px-6 sm:py-5"
          onMouseEnter={() => setPausedByInteraction(true)}
          onMouseLeave={() => setPausedByInteraction(false)}
        >
          {/* Segmented progress bars */}
          <div className="flex gap-1.5" role="tablist" aria-label="Recap slides">
            {Array.from({ length: totalSlides }).map((_, idx) => {
              const fill =
                idx < safeSlideIndex ? 100 : idx === safeSlideIndex ? (safeSlideIndex === totalSlides - 1 ? 100 : progress) : 0;
              return (
                <button
                  key={idx}
                  type="button"
                  role="tab"
                  aria-selected={idx === safeSlideIndex}
                  aria-label={`Slide ${idx + 1} of ${totalSlides}`}
                  onClick={() => goToSlide(idx)}
                  className="group relative h-2 flex-1 py-0.5 focus-visible:outline-none"
                >
                  <span className="block h-1 w-full overflow-hidden rounded-full bg-white/20">
                    <span
                      className="block h-full rounded-full bg-white transition-[width] duration-75"
                      style={{ width: `${fill}%` }}
                    />
                  </span>
                </button>
              );
            })}
          </div>

          {/* Story top controls */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-gradient-to-r from-violet-500 to-amber-400 px-2.5 py-0.5 text-[11px] font-bold text-slate-950">
                <CheckCircle2 className="h-3 w-3" aria-hidden />
                {RECAP_YEAR} RECAP
              </span>
              {canSwitch ? (
                <Select
                  value={activeTarget.id}
                  onOpenChange={setSelectOpen}
                  onValueChange={(val) => {
                    setSelectedId(val);
                    setSlideIndex(0);
                    setProgress(0);
                    setPlaying(true);
                  }}
                >
                  <SelectTrigger
                    aria-label="Select team member recap"
                    className="h-8 w-auto min-w-[11rem] max-w-[16rem] border-white/15 bg-white/10 text-xs text-white focus:ring-white/30"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {options.map((opt) => (
                      <SelectItem key={opt.id} value={opt.id}>
                        <span className="font-medium">{opt.label}</span>
                        <span className="ms-1.5 text-xs text-muted-foreground">({opt.jobCount})</span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <span className="truncate text-xs font-medium text-white/80">{activeTarget.label}</span>
              )}
            </div>

            <div className="flex items-center gap-1">
              {totalSlides > 1 && (
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  aria-label={playing ? "Pause recap" : "Play recap"}
                  onClick={() => setPlaying((p) => !p)}
                  className="h-8 w-8 text-white/80 hover:bg-white/10 hover:text-white"
                >
                  {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                </Button>
              )}
              <Button
                type="button"
                size="icon"
                variant="ghost"
                aria-label={soundOn ? "Mute soundtrack" : "Unmute soundtrack"}
                onClick={() => setSoundOn((s) => !s)}
                className="h-8 w-8 text-white/80 hover:bg-white/10 hover:text-white"
              >
                {soundOn ? <Volume2 className="h-4 w-4 text-amber-300" /> : <VolumeX className="h-4 w-4" />}
              </Button>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                aria-label="Replay recap"
                onClick={handleReplay}
                className="h-8 w-8 text-white/80 hover:bg-white/10 hover:text-white"
              >
                <RotateCcw className="h-4 w-4" />
              </Button>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                aria-label="Close recap"
                onClick={onClose}
                className="h-8 w-8 text-white/80 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Main story stage */}
          <div
            ref={stageRef}
            onClick={handleStageTap}
            className="relative mt-3 flex min-h-0 flex-1 cursor-pointer flex-col overflow-y-auto rounded-3xl border border-white/15 bg-[#0c0f1d] p-5 shadow-2xl sm:p-8"
            style={{ backgroundImage: SLIDE_BACKGROUNDS[safeSlideIndex % SLIDE_BACKGROUNDS.length] }}
          >
            <SlideContent
              key={`${activeTarget.id}:${safeSlideIndex}`}
              slideIndex={safeSlideIndex}
              stats={stats}
              onInspectJob={(job) => onOpenJob({ id: job.id, jobOrderNumber: job.jobOrderNumber })}
              shareCardRef={shareCardRef}
              exporting={exporting}
              onDownloadPng={() => void handleDownloadPng()}
              onDownloadPdf={() => void handleDownloadPdf()}
              onReplay={handleReplay}
            />
          </div>

          {/* Footer navigation */}
          {totalSlides > 1 && (
            <div className="mt-3 flex items-center justify-between gap-2 text-xs text-white/65">
              <Button
                type="button"
                size="sm"
                variant="ghost"
                disabled={safeSlideIndex === 0}
                onClick={goPrev}
                className="h-8 gap-1 text-white/80 hover:bg-white/10 hover:text-white disabled:opacity-30"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden /> Prev
              </Button>
              <span className="tabular-nums">
                {safeSlideIndex + 1} / {totalSlides} · Tap sides or use arrow keys
              </span>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                disabled={safeSlideIndex === totalSlides - 1}
                onClick={goNext}
                className="h-8 gap-1 text-white/80 hover:bg-white/10 hover:text-white disabled:opacity-30"
              >
                Next <ChevronRight className="h-4 w-4" aria-hidden />
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
