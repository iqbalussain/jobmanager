import type { DexieJobOrder } from "@/lib/dexieDb";
import { formatOmaniRial } from "@/utils/currency";
import type {
  RecapAward,
  RecapDeckRole,
  RecapJobHighlight,
  RecapSlideCaption,
  RecapSpotlight,
  RecapStats,
  RecapTargetOption,
} from "./types";

export const RECAP_YEAR = 2026;
const YEAR_PREFIX = `${RECAP_YEAR}`;

const FINISHED_STATUSES = new Set(["completed", "finished", "invoiced"]);
const PENDING_STATUSES = new Set(["pending", "designing", "in-progress", "out", "foc_sample"]);
const MONTH_LABELS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const FULL_MONTH_LABELS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export function canViewTeamRecap(role: string): boolean {
  return role === "admin" || role === "manager" || role === "job_order_manager";
}

export function mapRawRoleToDeckRole(rawRole: string): RecapDeckRole {
  if (rawRole === "designer") return "designer";
  if (rawRole === "salesman") return "salesman";
  if (canViewTeamRecap(rawRole)) return "admin";
  return "contributor";
}

export function formatDuration(ms: number | null): string {
  if (ms === null || !Number.isFinite(ms) || ms < 0) return "—";
  const minutes = Math.round(ms / 60_000);
  if (minutes < 1) return "< 1 min";
  if (minutes < 60) return `${minutes}m`;
  const hours = ms / 3_600_000;
  if (hours < 48) {
    const rounded = hours < 10 ? hours.toFixed(1).replace(/\.0$/, "") : String(Math.round(hours));
    return `${rounded} hr${rounded === "1" ? "" : "s"}`;
  }
  const days = hours / 24;
  if (days < 10) return `${days.toFixed(1).replace(/\.0$/, "")} days`;
  return `${Math.round(days)} days`;
}

function isInRecapYear(job: DexieJobOrder): boolean {
  return (
    Boolean(job.created_at?.startsWith(YEAR_PREFIX)) ||
    Boolean(job.delivered_at?.startsWith(YEAR_PREFIX)) ||
    Boolean(job.invoiced_at?.startsWith(YEAR_PREFIX))
  );
}

function parseMs(iso?: string | null): number | null {
  if (!iso) return null;
  const ms = Date.parse(iso);
  return Number.isFinite(ms) ? ms : null;
}

function getFinishedIso(job: DexieJobOrder): string | null {
  if (!FINISHED_STATUSES.has(job.status)) return null;
  return job.delivered_at || job.invoiced_at || job.updated_at || null;
}

function getTurnaroundMs(job: DexieJobOrder): number | null {
  const endIso = getFinishedIso(job);
  if (!endIso) return null;
  const startMs = parseMs(job.created_at);
  const endMs = parseMs(endIso);
  if (startMs === null || endMs === null || endMs < startMs) return null;
  return endMs - startMs;
}

function getApprovalTurnaroundMs(job: DexieJobOrder): number | null {
  if (!job.approved_at) return null;
  const startMs = parseMs(job.created_at);
  const approvedMs = parseMs(job.approved_at);
  if (startMs === null || approvedMs === null || approvedMs < startMs) return null;
  return approvedMs - startMs;
}

function toHighlight(job: DexieJobOrder, durationMs: number | null, finishedAt: string | null = getFinishedIso(job)): RecapJobHighlight {
  return {
    id: job.id,
    jobOrderNumber: job.job_order_number,
    title: job.job_title || job.job_order_details || job.description_plain || `Job Order ${job.job_order_number}`,
    customer: job.customer_name || "Unknown Customer",
    status: job.status,
    totalValue: Number(job.total_value) || 0,
    createdAt: job.created_at,
    finishedAt,
    durationMs,
    durationLabel: formatDuration(durationMs),
    priority: job.priority,
    branch: job.branch || "Main",
  };
}

function compareTimedJobsAsc(a: { job: DexieJobOrder; ms: number }, b: { job: DexieJobOrder; ms: number }): number {
  if (a.ms !== b.ms) return a.ms - b.ms;
  const cCmp = (a.job.created_at || "").localeCompare(b.job.created_at || "");
  if (cCmp !== 0) return cCmp;
  return (a.job.job_order_number || "").localeCompare(b.job.job_order_number || "");
}

function isJobOwnedByUser(job: DexieJobOrder, userId: string, deckRole: RecapDeckRole, userName?: string): boolean {
  if (deckRole === "designer") {
    return job.designer_id === userId || (Boolean(userName) && job.assignee === userName);
  }
  if (deckRole === "salesman") {
    return job.salesman_id === userId || job.created_by === userId;
  }
  if (deckRole === "admin") {
    return (
      job.created_by === userId ||
      job.approved_by === userId ||
      job.designer_id === userId ||
      job.salesman_id === userId
    );
  }
  return (
    job.created_by === userId ||
    job.designer_id === userId ||
    job.salesman_id === userId ||
    (Boolean(userName) && job.assignee === userName)
  );
}

function topEntry<T>(counts: Map<string, T>, scoreOf: (val: T) => number): { name: string; data: T } | null {
  let best: { name: string; data: T; score: number } | null = null;
  for (const [name, data] of counts.entries()) {
    const score = scoreOf(data);
    if (!best || score > best.score || (score === best.score && name.localeCompare(best.name) < 0)) {
      best = { name, data, score };
    }
  }
  return best ? { name: best.name, data: best.data } : null;
}

/**
 * Builds the list of selectable recap targets from local Dexie jobs.
 * Managers/Admins get Company-Wide, their personal Ops deck, and every team member seen in 2026 jobs.
 */
export function buildRecapTargetOptions(
  dexieJobs: DexieJobOrder[],
  currentUserId: string,
  currentUserRole: string,
  currentUserName: string,
): RecapTargetOption[] {
  const jobs2026 = dexieJobs.filter(isInRecapYear);
  const myDeckRole = mapRawRoleToDeckRole(currentUserRole);

  if (!canViewTeamRecap(currentUserRole)) {
    const myJobs = jobs2026.filter((j) => isJobOwnedByUser(j, currentUserId, myDeckRole, currentUserName));
    return [
      {
        id: currentUserId || "self",
        label: currentUserName || "My Recap",
        subtitle: `${roleDisplayLabel(myDeckRole)} · Personal 2026`,
        deckRole: myDeckRole,
        rawRole: currentUserRole,
        userId: currentUserId,
        jobCount: myJobs.length,
      },
    ];
  }

  const options: RecapTargetOption[] = [
    {
      id: "company",
      label: "Company-Wide 2026",
      subtitle: "All teams & branches",
      deckRole: "company",
      rawRole: "company",
      jobCount: jobs2026.length,
    },
    {
      id: `self:${currentUserId}`,
      label: `${currentUserName || "My"} (You)`,
      subtitle: `${roleDisplayLabel("admin")} · Personal 2026`,
      deckRole: "admin",
      rawRole: currentUserRole,
      userId: currentUserId,
      jobCount: jobs2026.filter((j) => isJobOwnedByUser(j, currentUserId, "admin", currentUserName)).length,
    },
  ];

  // Discover designers & salesmen directly from Dexie job records (no extra Supabase query)
  const memberMap = new Map<string, { name: string; roles: Set<"designer" | "salesman">; jobs: Set<string> }>();

  for (const job of jobs2026) {
    if (job.designer_id && job.designer_id !== currentUserId) {
      const name = job.designer_name && job.designer_name !== "Unassigned" ? job.designer_name : "Designer";
      const entry = memberMap.get(job.designer_id) ?? { name, roles: new Set(), jobs: new Set() };
      if (entry.name === "Designer" && name !== "Designer") entry.name = name;
      entry.roles.add("designer");
      entry.jobs.add(job.id);
      memberMap.set(job.designer_id, entry);
    }
    if (job.salesman_id && job.salesman_id !== currentUserId) {
      const name = job.salesman_name && job.salesman_name !== "Unassigned" ? job.salesman_name : "Salesman";
      const entry = memberMap.get(job.salesman_id) ?? { name, roles: new Set(), jobs: new Set() };
      if (entry.name === "Salesman" && name !== "Salesman") entry.name = name;
      entry.roles.add("salesman");
      entry.jobs.add(job.id);
      memberMap.set(job.salesman_id, entry);
    }
  }

  const memberOptions: RecapTargetOption[] = [];
  for (const [uid, info] of memberMap.entries()) {
    const primaryRole: RecapDeckRole = info.roles.has("designer") ? "designer" : "salesman";
    memberOptions.push({
      id: `user:${uid}`,
      label: info.name,
      subtitle: `${roleDisplayLabel(primaryRole)} · ${info.jobs.size} job${info.jobs.size === 1 ? "" : "s"}`,
      deckRole: primaryRole,
      rawRole: primaryRole,
      userId: uid,
      jobCount: info.jobs.size,
    });
  }

  memberOptions.sort((a, b) => b.jobCount - a.jobCount || a.label.localeCompare(b.label));
  return [...options, ...memberOptions];
}

export function roleDisplayLabel(deckRole: RecapDeckRole): string {
  switch (deckRole) {
    case "company":
      return "Company Summary";
    case "admin":
      return "Operations Lead";
    case "designer":
      return "Designer";
    case "salesman":
      return "Salesman";
    case "contributor":
      return "Team Member";
  }
}

function computeRecapAward(params: {
  deckRole: RecapDeckRole;
  totalJobs: number;
  completedCount: number;
  completionRate: number;
  avgTurnaroundMs: number | null;
  teamAvgTurnaroundMs: number | null;
  cancelledCount: number;
  fastestJob: RecapJobHighlight | null;
  longestJob: RecapJobHighlight | null;
  spotlight: RecapSpotlight;
}): RecapAward {
  const {
    deckRole,
    totalJobs,
    completedCount,
    completionRate,
    avgTurnaroundMs,
    teamAvgTurnaroundMs,
    cancelledCount,
    fastestJob,
    longestJob,
    spotlight,
  } = params;

  if (totalJobs === 0) {
    return {
      id: "fresh-canvas",
      title: "Fresh Canvas",
      subtitle: "Ready for Lift-Off",
      reason: "No 2026 jobs recorded yet — your 2026 story starts with the very next order.",
      accent: "sky",
      icon: "sparkles",
    };
  }

  if (completedCount === 0) {
    return {
      id: "momentum-builder",
      title: "Momentum Builder",
      subtitle: "Pipeline in Motion",
      reason: `${totalJobs} job${totalJobs === 1 ? "" : "s"} actively moving through your 2026 pipeline.`,
      accent: "violet",
      icon: "mountain",
    };
  }

  if (deckRole === "designer") {
    if (avgTurnaroundMs !== null && teamAvgTurnaroundMs !== null && avgTurnaroundMs <= teamAvgTurnaroundMs * 0.8) {
      return {
        id: "speed-demon",
        title: "Speed Demon",
        subtitle: "Fastest Studio Turnaround",
        reason: `Averaged ${formatDuration(avgTurnaroundMs)} per job — beating the team pace of ${formatDuration(teamAvgTurnaroundMs)}.`,
        accent: "amber",
        icon: "zap",
      };
    }
    if (completedCount >= 5 && spotlight.zeroRejectionCount === totalJobs) {
      return {
        id: "zero-rework",
        title: "Zero-Rework Pro",
        subtitle: "100% Clean Approvals",
        reason: `All ${totalJobs} jobs cleared without a single rejection in 2026.`,
        accent: "emerald",
        icon: "shield",
      };
    }
    if (spotlight.onTimeRate !== null && spotlight.onTimeRate >= 85 && spotlight.dueTrackedCount >= 3) {
      return {
        id: "precision-crafter",
        title: "Precision Crafter",
        subtitle: `${spotlight.onTimeRate}% On-Time Delivery`,
        reason: `Hit ${spotlight.onTimeCount} of ${spotlight.dueTrackedCount} deadlines with consistent craft.`,
        accent: "violet",
        icon: "trophy",
      };
    }
  }

  if (deckRole === "salesman") {
    if (spotlight.totalRevenue > 0 && spotlight.highestValueJob && spotlight.highestValueJob.totalValue > 0) {
      if (spotlight.repeatCustomersCount >= 2 && spotlight.topRepeatCustomer) {
        return {
          id: "client-magnet",
          title: "Client Favorite",
          subtitle: `${spotlight.repeatCustomersCount} Repeat Accounts`,
          reason: `Built lasting trust in 2026 — led by ${spotlight.topRepeatCustomer.name} (${spotlight.topRepeatCustomer.count} orders).`,
          accent: "rose",
          icon: "heart",
        };
      }
      return {
        id: "top-closer",
        title: "Top Closer",
        subtitle: formatOmaniRial(spotlight.totalRevenue),
        reason: `Delivered ${completedCount} finished orders led by #${spotlight.highestValueJob.jobOrderNumber}.`,
        accent: "amber",
        icon: "crown",
      };
    }
  }

  if (deckRole === "admin" || deckRole === "company") {
    if (completionRate >= 75 && completedCount >= 10) {
      return {
        id: "throughput-titan",
        title: "Throughput Titan",
        subtitle: `${completionRate}% Completion Rate`,
        reason: `Guided ${completedCount} jobs across the finish line with ${formatDuration(avgTurnaroundMs)} average cycle time.`,
        accent: "emerald",
        icon: "crown",
      };
    }
  }

  if (cancelledCount === 0 && completedCount >= 3) {
    return {
      id: "zero-rework",
      title: "Zero-Drop Finisher",
      subtitle: `${completedCount} Delivered, 0 Cancelled`,
      reason: `Every active order stayed on track — anchored by sprint #${fastestJob?.jobOrderNumber ?? "—"}.`,
      accent: "emerald",
      icon: "shield",
    };
  }

  if (longestJob && longestJob.durationMs && longestJob.durationMs >= 7 * 24 * 3_600_000) {
    return {
      id: "marathon-finisher",
      title: "Marathon Finisher",
      subtitle: "Endurance & Follow-Through",
      reason: `Saw flagship job #${longestJob.jobOrderNumber} through a ${longestJob.durationLabel} journey to completion.`,
      accent: "violet",
      icon: "mountain",
    };
  }

  return {
    id: "speed-demon",
    title: "Momentum Maker",
    subtitle: `${completedCount} Jobs Completed`,
    reason: fastestJob
      ? `Clocked a ${fastestJob.durationLabel} sprint on #${fastestJob.jobOrderNumber} for ${fastestJob.customer}.`
      : `Delivered ${completedCount} completed jobs across 2026.`,
    accent: "amber",
    icon: "zap",
  };
}

function buildCaptions(stats: Omit<RecapStats, "captions">): RecapSlideCaption {
  const { target, totalJobs, completedCount, pendingCount, completionRate, avgTurnaroundLabel, teamAvgTurnaroundLabel, busiestMonth, fastestJob, longestJob, longestIsOpenMilestone, spotlight, award } = stats;
  const name = target.deckRole === "company" ? "The JobFlow team" : target.label.replace(/\s*\(You\)$/, "");

  if (totalJobs === 0) {
    return {
      intro: `${name} has a clean slate for ${RECAP_YEAR}. As soon as new job orders land, every milestone will light up here.`,
      volume: "No 2026 jobs matched this profile yet.",
      speed: "No completed turnaround times recorded yet.",
      milestone: "No milestone jobs logged yet.",
      roleSpotlight: "Insights unlock automatically as jobs move through design, production, and invoicing.",
      award: award.reason,
    };
  }

  const intro =
    target.deckRole === "company"
      ? `${RECAP_YEAR} in full motion: ${totalJobs.toLocaleString()} job orders orchestrated across the entire studio.`
      : `${name}, here is your ${RECAP_YEAR} story — ${totalJobs.toLocaleString()} job${totalJobs === 1 ? "" : "s"} shaped by your work.`;

  const volume =
    completedCount > 0
      ? `${completedCount.toLocaleString()} finished (${completionRate}% completion) with ${pendingCount.toLocaleString()} still moving${busiestMonth ? ` — peaking in ${FULL_MONTH_LABELS[busiestMonth.index]} (${busiestMonth.count} jobs)` : ""}.`
      : `${pendingCount.toLocaleString()} job${pendingCount === 1 ? "" : "s"} currently active in your 2026 queue.`;

  const speed = fastestJob
    ? `Lightning turnaround: #${fastestJob.jobOrderNumber} went from intake to finish in ${fastestJob.durationLabel} (your average: ${avgTurnaroundLabel} vs. team ${teamAvgTurnaroundLabel}).`
    : "Complete your first 2026 job to unlock your personal speed benchmark.";

  const milestone = longestJob
    ? longestIsOpenMilestone
      ? `Deepest active marathon: #${longestJob.jobOrderNumber} for ${longestJob.customer} — carrying major scope across ${longestJob.durationLabel}.`
      : `Biggest endurance win: #${longestJob.jobOrderNumber} for ${longestJob.customer} crossed the finish line after ${longestJob.durationLabel}.`
    : "No endurance milestone recorded yet.";

  let roleSpotlight = "";
  if (target.deckRole === "designer") {
    const bits: string[] = [];
    if (spotlight.onTimeRate !== null) bits.push(`${spotlight.onTimeRate}% on-time delivery`);
    if (spotlight.fastestApprovalJob) bits.push(`fastest sign-off on #${spotlight.fastestApprovalJob.jobOrderNumber} (${spotlight.fastestApprovalJob.durationLabel})`);
    if (spotlight.topCustomer) bits.push(`top partner ${spotlight.topCustomer.name}`);
    roleSpotlight = bits.length > 0 ? `Craft highlights: ${bits.join(" · ")}.` : "Steady creative execution across every brief.";
  } else if (target.deckRole === "salesman") {
    roleSpotlight =
      spotlight.totalRevenue > 0
        ? `Closed ${formatOmaniRial(spotlight.totalRevenue)} across 2026 with ${spotlight.repeatCustomersCount} repeat client${spotlight.repeatCustomersCount === 1 ? "" : "s"}.`
        : `${spotlight.repeatCustomersCount} repeat client${spotlight.repeatCustomersCount === 1 ? "" : "s"} kept coming back in 2026.`;
  } else if (target.deckRole === "admin" || target.deckRole === "company") {
    const parts: string[] = [];
    if (spotlight.totalRevenue > 0) parts.push(`${formatOmaniRial(spotlight.totalRevenue)} total value`);
    if (spotlight.topDesigner) parts.push(`top designer ${spotlight.topDesigner.name} (${spotlight.topDesigner.count})`);
    if (spotlight.topSalesman) parts.push(`top closer ${spotlight.topSalesman.name} (${spotlight.topSalesman.count})`);
    roleSpotlight = parts.length > 0 ? parts.join(" · ") + "." : `Coordinated ${spotlight.totalCoordinated} jobs across branches.`;
  } else {
    roleSpotlight = spotlight.topCustomer
      ? `Most frequent collaboration: ${spotlight.topCustomer.name} (${spotlight.topCustomer.count} jobs).`
      : `Contributed across ${totalJobs} job orders in 2026.`;
  }

  return {
    intro,
    volume,
    speed,
    milestone,
    roleSpotlight,
    award: award.reason,
  };
}

/** Computes the full personalized 2026 Recap dataset purely from local Dexie job records. */
export function computeRecapStats(
  dexieJobs: DexieJobOrder[],
  target: RecapTargetOption,
  referenceNowMs: number = Date.now(),
): RecapStats {
  const all2026Jobs = dexieJobs.filter(isInRecapYear);

  // Team baseline turnaround across all 2026 finished jobs
  const teamDurations = all2026Jobs
    .map(getTurnaroundMs)
    .filter((ms): ms is number => ms !== null);
  const teamAvgTurnaroundMs =
    teamDurations.length > 0
      ? Math.round(teamDurations.reduce((sum, n) => sum + n, 0) / teamDurations.length)
      : null;

  const scopedJobs =
    target.deckRole === "company"
      ? all2026Jobs
      : all2026Jobs.filter((job) => isJobOwnedByUser(job, target.userId || target.id, target.deckRole, target.label));

  let completedCount = 0;
  let pendingCount = 0;
  let cancelledCount = 0;
  const monthlyCounts = Array<number>(12).fill(0);
  const timedFinished: Array<{ job: DexieJobOrder; ms: number }> = [];

  const customerMap = new Map<string, number>();
  const branchMap = new Map<string, number>();
  const designerMap = new Map<string, number>();
  const salesmanMap = new Map<string, { count: number; value: number }>();

  let totalRevenue = 0;
  let totalApproved = 0;
  let zeroRejectionCount = 0;
  let createdCount = 0;
  let dueTrackedCount = 0;
  let onTimeCount = 0;

  let fastestApproval: { job: DexieJobOrder; ms: number } | null = null;
  let highestValueJobRec: DexieJobOrder | null = null;
  let flagshipCandidate: { job: DexieJobOrder; score: number; durationMs: number | null } | null = null;

  for (const job of scopedJobs) {
    if (FINISHED_STATUSES.has(job.status)) completedCount += 1;
    else if (PENDING_STATUSES.has(job.status)) pendingCount += 1;
    else if (job.status === "cancelled") cancelledCount += 1;

    if (job.created_at?.startsWith(YEAR_PREFIX)) {
      const monthIdx = Number(job.created_at.slice(5, 7)) - 1;
      if (monthIdx >= 0 && monthIdx < 12) monthlyCounts[monthIdx] += 1;
    }

    const durationMs = getTurnaroundMs(job);
    if (durationMs !== null) {
      timedFinished.push({ job, ms: durationMs });
    }

    if (job.customer_name && job.customer_name !== "Unknown Customer") {
      customerMap.set(job.customer_name, (customerMap.get(job.customer_name) ?? 0) + 1);
    }
    if (job.branch) {
      branchMap.set(job.branch, (branchMap.get(job.branch) ?? 0) + 1);
    }
    if (job.designer_name && job.designer_name !== "Unassigned") {
      designerMap.set(job.designer_name, (designerMap.get(job.designer_name) ?? 0) + 1);
    }
    if (job.salesman_name && job.salesman_name !== "Unassigned") {
      const prev = salesmanMap.get(job.salesman_name) ?? { count: 0, value: 0 };
      prev.count += 1;
      if (job.status !== "cancelled") prev.value += Number(job.total_value) || 0;
      salesmanMap.set(job.salesman_name, prev);
    }

    const val = Number(job.total_value) || 0;
    if (job.status !== "cancelled") {
      totalRevenue += val;
      if (
        !highestValueJobRec ||
        val > (Number(highestValueJobRec.total_value) || 0) ||
        (val === (Number(highestValueJobRec.total_value) || 0) &&
          job.job_order_number.localeCompare(highestValueJobRec.job_order_number) < 0)
      ) {
        highestValueJobRec = job;
      }
    }

    if (job.approval_status === "approved") totalApproved += 1;
    if (job.approval_status !== "rejected") zeroRejectionCount += 1;
    if (target.userId && job.created_by === target.userId) createdCount += 1;

    const approvalMs = getApprovalTurnaroundMs(job);
    if (approvalMs !== null) {
      if (!fastestApproval || approvalMs < fastestApproval.ms) {
        fastestApproval = { job, ms: approvalMs };
      }
    }

    if (durationMs !== null && job.due_date) {
      const dueEndMs = parseMs(`${job.due_date.slice(0, 10)}T23:59:59.999Z`);
      const endMs = parseMs(getFinishedIso(job));
      if (dueEndMs !== null && endMs !== null) {
        dueTrackedCount += 1;
        if (endMs <= dueEndMs) onTimeCount += 1;
      }
    }

    const complexityScore = (durationMs ?? 0) / 3_600_000 + val * 0.25 + (job.priority === "high" || job.priority === "urgent" ? 24 : 0);
    if (!flagshipCandidate || complexityScore > flagshipCandidate.score) {
      flagshipCandidate = { job, score: complexityScore, durationMs };
    }
  }

  timedFinished.sort(compareTimedJobsAsc);

  const fastestEntry = timedFinished[0] ?? null;
  const fastestJob = fastestEntry ? toHighlight(fastestEntry.job, fastestEntry.ms) : null;

  let longestJob: RecapJobHighlight | null = null;
  let longestIsOpenMilestone = false;

  if (timedFinished.length >= 2) {
    const last = timedFinished[timedFinished.length - 1];
    longestJob = toHighlight(last.job, last.ms);
  } else {
    // Either 0 or 1 timed finished jobs: pick the longest-running open job as the endurance milestone if distinct
    const openCandidates = scopedJobs
      .filter((j) => PENDING_STATUSES.has(j.status) && j.id !== fastestEntry?.job.id)
      .map((j) => {
        const start = parseMs(j.created_at);
        const ageMs = start !== null && referenceNowMs >= start ? referenceNowMs - start : null;
        return { job: j, ageMs };
      })
      .filter((item): item is { job: DexieJobOrder; ageMs: number } => item.ageMs !== null)
      .sort((a, b) => b.ageMs - a.ageMs);

    if (openCandidates.length > 0) {
      longestJob = toHighlight(openCandidates[0].job, openCandidates[0].ageMs, null);
      longestIsOpenMilestone = true;
    } else if (timedFinished.length === 1) {
      longestJob = toHighlight(timedFinished[0].job, timedFinished[0].ms);
    }
  }

  const avgTurnaroundMs =
    timedFinished.length > 0
      ? Math.round(timedFinished.reduce((sum, item) => sum + item.ms, 0) / timedFinished.length)
      : null;

  let busiestMonth: RecapStats["busiestMonth"] = null;
  for (let i = 0; i < 12; i++) {
    if (monthlyCounts[i] > 0 && (!busiestMonth || monthlyCounts[i] > busiestMonth.count)) {
      busiestMonth = { index: i, label: MONTH_LABELS[i], count: monthlyCounts[i] };
    }
  }

  const totalJobs = scopedJobs.length;
  const nonCancelled = Math.max(0, totalJobs - cancelledCount);
  const completionRate = nonCancelled > 0 ? Math.round((completedCount / nonCancelled) * 100) : 0;

  let paceSummary = "Complete a job in 2026 to see your pace vs. team average.";
  if (avgTurnaroundMs !== null && teamAvgTurnaroundMs !== null && teamAvgTurnaroundMs > 0) {
    if (target.deckRole === "company") {
      paceSummary = `Company-wide median throughput averaged ${formatDuration(avgTurnaroundMs)} per completed job.`;
    } else {
      const ratio = (teamAvgTurnaroundMs - avgTurnaroundMs) / teamAvgTurnaroundMs;
      const pct = Math.abs(Math.round(ratio * 100));
      if (pct < 5) paceSummary = `Right on the studio average (${formatDuration(teamAvgTurnaroundMs)}).`;
      else if (ratio > 0) paceSummary = `${pct}% faster than the studio average of ${formatDuration(teamAvgTurnaroundMs)}.`;
      else paceSummary = `${pct}% longer per job than studio average — tackling deeper briefs.`;
    }
  }

  let repeatCustomersCount = 0;
  let topRepeatCustomer: { name: string; count: number } | null = null;
  for (const [name, count] of customerMap.entries()) {
    if (count >= 2) {
      repeatCustomersCount += 1;
      if (!topRepeatCustomer || count > topRepeatCustomer.count) {
        topRepeatCustomer = { name, count };
      }
    }
  }

  const topCust = topEntry(customerMap, (n) => n);
  const topBr = topEntry(branchMap, (n) => n);
  const topDes = topEntry(designerMap, (n) => n);
  const topSal = topEntry(salesmanMap, (d) => d.value * 1000 + d.count);

  const spotlight: RecapSpotlight = {
    fastestApprovalJob: fastestApproval
      ? toHighlight(fastestApproval.job, fastestApproval.ms, fastestApproval.job.approved_at ?? null)
      : null,
    onTimeRate: dueTrackedCount > 0 ? Math.round((onTimeCount / dueTrackedCount) * 100) : null,
    onTimeCount,
    dueTrackedCount,
    flagshipJob: flagshipCandidate
      ? toHighlight(flagshipCandidate.job, flagshipCandidate.durationMs)
      : null,
    zeroRejectionCount,
    totalRevenue,
    highestValueJob: highestValueJobRec
      ? toHighlight(highestValueJobRec, getTurnaroundMs(highestValueJobRec))
      : null,
    fastestClosureJob: fastestJob,
    repeatCustomersCount,
    topRepeatCustomer,
    totalCoordinated: totalJobs,
    totalApproved,
    topDesigner: topDes ? { name: topDes.name, count: topDes.data } : null,
    topSalesman: topSal ? { name: topSal.name, count: topSal.data.count, value: topSal.data.value } : null,
    topCustomer: topCust ? { name: topCust.name, count: topCust.data } : null,
    topBranch: topBr ? { name: topBr.name, count: topBr.data } : null,
    createdCount,
  };

  const award = computeRecapAward({
    deckRole: target.deckRole,
    totalJobs,
    completedCount,
    completionRate,
    avgTurnaroundMs,
    teamAvgTurnaroundMs,
    cancelledCount,
    fastestJob,
    longestJob,
    spotlight,
  });

  const partialStats: Omit<RecapStats, "captions"> = {
    year: RECAP_YEAR,
    target,
    totalJobs,
    completedCount,
    pendingCount,
    cancelledCount,
    completionRate,
    avgTurnaroundMs,
    avgTurnaroundLabel: formatDuration(avgTurnaroundMs),
    teamAvgTurnaroundMs,
    teamAvgTurnaroundLabel: formatDuration(teamAvgTurnaroundMs),
    paceSummary,
    monthlyCounts,
    busiestMonth,
    fastestJob,
    longestJob,
    longestIsOpenMilestone,
    spotlight,
    award,
  };

  return {
    ...partialStats,
    captions: buildCaptions(partialStats),
  };
}
