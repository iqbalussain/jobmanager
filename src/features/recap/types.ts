import type { JobStatus } from "@/types/jobOrder";

export type RecapDeckRole = "company" | "admin" | "designer" | "salesman" | "contributor";

export interface RecapTargetOption {
  id: string;
  label: string;
  subtitle: string;
  deckRole: RecapDeckRole;
  rawRole: string;
  userId?: string;
  jobCount: number;
}

export interface RecapJobHighlight {
  id: string;
  jobOrderNumber: string;
  title: string;
  customer: string;
  status: JobStatus;
  totalValue: number;
  createdAt: string;
  finishedAt: string | null;
  durationMs: number | null;
  durationLabel: string;
  priority: string;
  branch: string;
}

export interface RecapAward {
  id: string;
  title: string;
  subtitle: string;
  reason: string;
  accent: "amber" | "violet" | "emerald" | "rose" | "sky";
  icon: "zap" | "trophy" | "shield" | "mountain" | "heart" | "crown" | "sparkles";
}

export interface RecapSlideCaption {
  intro: string;
  volume: string;
  speed: string;
  milestone: string;
  roleSpotlight: string;
  award: string;
}

export interface RecapSpotlight {
  // Designer
  fastestApprovalJob: RecapJobHighlight | null;
  onTimeRate: number | null;
  onTimeCount: number;
  dueTrackedCount: number;
  flagshipJob: RecapJobHighlight | null;
  zeroRejectionCount: number;
  // Salesman
  totalRevenue: number;
  highestValueJob: RecapJobHighlight | null;
  fastestClosureJob: RecapJobHighlight | null;
  repeatCustomersCount: number;
  topRepeatCustomer: { name: string; count: number } | null;
  // Admin / Company
  totalCoordinated: number;
  totalApproved: number;
  topDesigner: { name: string; count: number } | null;
  topSalesman: { name: string; count: number; value: number } | null;
  topCustomer: { name: string; count: number } | null;
  topBranch: { name: string; count: number } | null;
  // Contributor
  createdCount: number;
}

export interface RecapStats {
  year: number;
  target: RecapTargetOption;
  totalJobs: number;
  completedCount: number;
  pendingCount: number;
  cancelledCount: number;
  completionRate: number;
  avgTurnaroundMs: number | null;
  avgTurnaroundLabel: string;
  teamAvgTurnaroundMs: number | null;
  teamAvgTurnaroundLabel: string;
  paceSummary: string;
  monthlyCounts: number[];
  busiestMonth: { index: number; label: string; count: number } | null;
  fastestJob: RecapJobHighlight | null;
  longestJob: RecapJobHighlight | null;
  longestIsOpenMilestone: boolean;
  spotlight: RecapSpotlight;
  award: RecapAward;
  captions: RecapSlideCaption;
}
