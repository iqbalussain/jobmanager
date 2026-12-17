import { forwardRef } from "react";
import { Award, Crown, Flame, Heart, Mountain, ShieldCheck, Sparkles, Trophy, Zap } from "lucide-react";
import { formatOmaniRial } from "@/utils/currency";
import { roleDisplayLabel } from "./recapEngine";
import type { RecapAward, RecapStats } from "./types";

function AwardBadgeIcon({ icon, className }: { icon: RecapAward["icon"]; className?: string }) {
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

const ACCENT_RING: Record<RecapAward["accent"], string> = {
  amber: "from-amber-400/25 via-orange-500/15 to-transparent border-amber-400/40 text-amber-200",
  violet: "from-violet-400/25 via-fuchsia-500/15 to-transparent border-violet-400/40 text-violet-200",
  emerald: "from-emerald-400/25 via-teal-500/15 to-transparent border-emerald-400/40 text-emerald-200",
  rose: "from-rose-400/25 via-pink-500/15 to-transparent border-rose-400/40 text-rose-200",
  sky: "from-sky-400/25 via-indigo-500/15 to-transparent border-sky-400/40 text-sky-200",
};

interface RecapShareCardProps {
  stats: RecapStats;
  className?: string;
}

export const RecapShareCard = forwardRef<HTMLDivElement, RecapShareCardProps>(function RecapShareCard(
  { stats, className = "" },
  ref,
) {
  const { target, award, spotlight, completedCount, pendingCount, fastestJob, longestJob, avgTurnaroundLabel, busiestMonth } = stats;
  const displayName = target.deckRole === "company" ? "JobFlow Studio" : target.label.replace(/\s*\(You\)$/, "");

  let heroMetricLabel = "Busiest Month";
  let heroMetricValue = busiestMonth ? `${busiestMonth.label} (${busiestMonth.count})` : "—";

  if (target.deckRole === "salesman" || target.deckRole === "company" || target.deckRole === "admin") {
    if (spotlight.totalRevenue > 0) {
      heroMetricLabel = "2026 Value";
      heroMetricValue = formatOmaniRial(spotlight.totalRevenue);
    } else if (spotlight.topCustomer) {
      heroMetricLabel = "Top Account";
      heroMetricValue = spotlight.topCustomer.name;
    }
  } else if (target.deckRole === "designer") {
    if (spotlight.onTimeRate !== null) {
      heroMetricLabel = "On-Time Rate";
      heroMetricValue = `${spotlight.onTimeRate}%`;
    } else if (spotlight.topCustomer) {
      heroMetricLabel = "Top Client";
      heroMetricValue = spotlight.topCustomer.name;
    }
  }

  return (
    <div
      ref={ref}
      className={`relative overflow-hidden rounded-2xl border border-white/15 bg-[#0c0f1d] p-5 text-white shadow-2xl ${className}`}
      style={{
        backgroundImage:
          "radial-gradient(circle at 12% 10%, rgba(124, 58, 237, 0.35), transparent 45%), radial-gradient(circle at 88% 85%, rgba(245, 158, 11, 0.25), transparent 45%)",
      }}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-amber-200">
          <Sparkles className="h-3 w-3" aria-hidden />
          JOBFLOW · {stats.year} RECAP
        </span>
        <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-medium text-white/80">
          {roleDisplayLabel(target.deckRole)}
        </span>
      </div>

      <div className="mt-4">
        <h3 className="truncate text-xl font-bold tracking-tight text-white">{displayName}</h3>
        <p className="mt-0.5 text-xs text-white/65">
          {stats.totalJobs.toLocaleString()} job{stats.totalJobs === 1 ? "" : "s"} in {stats.year} · Avg turnaround {avgTurnaroundLabel}
        </p>
      </div>

      <div className={`mt-4 rounded-xl border bg-gradient-to-br p-3.5 ${ACCENT_RING[award.accent]}`}>
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10">
            <AwardBadgeIcon icon={award.icon} className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-white/70">
              <Award className="h-3 w-3" aria-hidden /> Best Award
            </p>
            <p className="truncate text-base font-bold text-white">{award.title}</p>
            <p className="truncate text-xs text-white/80">{award.subtitle}</p>
          </div>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2.5">
        <div className="rounded-xl border border-white/10 bg-white/5 p-3">
          <p className="text-[11px] text-white/60">Completed</p>
          <p className="mt-0.5 text-lg font-bold tabular-nums text-emerald-300">{completedCount.toLocaleString()}</p>
        </div>
        <div className="rounded-xl border border-white/10 bg-white/5 p-3">
          <p className="text-[11px] text-white/60">Active / Pending</p>
          <p className="mt-0.5 text-lg font-bold tabular-nums text-amber-300">{pendingCount.toLocaleString()}</p>
        </div>
        <div className="rounded-xl border border-white/10 bg-white/5 p-3">
          <p className="text-[11px] text-white/60">Fastest Sprint</p>
          <p className="mt-0.5 truncate text-base font-bold tabular-nums text-sky-300">
            {fastestJob ? fastestJob.durationLabel : "—"}
          </p>
        </div>
        <div className="rounded-xl border border-white/10 bg-white/5 p-3">
          <p className="text-[11px] text-white/60">{heroMetricLabel}</p>
          <p className="mt-0.5 truncate text-base font-bold tabular-nums text-violet-200">{heroMetricValue}</p>
        </div>
      </div>

      {(fastestJob || longestJob) && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-[11px] text-white/75">
          {fastestJob && (
            <span className="inline-flex items-center gap-1 truncate">
              <Flame className="h-3.5 w-3.5 text-amber-300" aria-hidden />
              Fastest: <strong className="font-mono text-white">#{fastestJob.jobOrderNumber}</strong>
            </span>
          )}
          {longestJob && (
            <span className="inline-flex items-center gap-1 truncate">
              <Mountain className="h-3.5 w-3.5 text-violet-300" aria-hidden />
              Milestone: <strong className="font-mono text-white">#{longestJob.jobOrderNumber}</strong>
            </span>
          )}
        </div>
      )}
    </div>
  );
});
