import { useRef, type ComponentType } from "react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { useCountUp } from "@/lib/motion";
import { TiltCard } from "@/components/motion/TiltCard";
import { useSeasonalOverlayEnabled } from "@/components/motion/SeasonalOverlayLayer";
import { KpiCornerFestiveAccent } from "@/components/motion/WinterDecorations";
import type { Tone } from "@/components/ui/tones";
import { Sparkline } from "./Sparkline";
import { Ring } from "./Ring";

const toneText: Record<Tone, string> = {
  lavender: "text-violet-600 dark:text-violet-300",
  mint: "text-teal-600 dark:text-teal-300",
  sky: "text-sky-600 dark:text-sky-300",
  peach: "text-amber-600 dark:text-amber-300",
  rose: "text-rose-600 dark:text-rose-300",
};

interface Props {
  label: string;
  value: number;
  format: (n: number) => string;
  hint: string;
  icon: ComponentType<{ className?: string }>;
  tone: Tone;
  /** Percent change against the previous period. null hides it. */
  delta?: number | null;
  /** Sparkline series (oldest to newest). */
  series?: number[];
  /** Progress ring from 0 to 1, with a short label for screen readers. */
  ring?: { value: number; label: string };
}

const seasonalCardTint: Record<Tone, string> = {
  lavender: "bg-gradient-to-br from-[#F7F3FF] via-white to-[#EFE8FF] border-[#D8C8FA] dark:from-[#1F1830] dark:via-[#181424] dark:to-[#1D162C]",
  peach: "bg-gradient-to-br from-[#FFFDF2] via-white to-[#FEF3D6] border-[#F6DDA0] dark:from-[#241E14] dark:via-[#1B171D] dark:to-[#221B15]",
  sky: "bg-gradient-to-br from-[#F2F9FF] via-white to-[#E2F1FF] border-[#BDDDFC] dark:from-[#141E2B] dark:via-[#171824] dark:to-[#15202E]",
  rose: "bg-gradient-to-br from-[#FFF5F7] via-white to-[#FFE6EB] border-[#F8C4CE] dark:from-[#28161E] dark:via-[#1B151E] dark:to-[#24151D]",
  mint: "bg-gradient-to-br from-[#F0FDF9] via-white to-[#DCFCE7] border-[#A7F3D0] dark:from-[#122420] dark:via-[#161B20] dark:to-[#13221F]",
};

/** Dense, neutral KPI card. Colour is limited to the icon and the small chart. */
export function KpiCard({ label, value, format, hint, icon: Icon, tone, delta, series, ring }: Props) {
  const num = useRef<HTMLDivElement>(null);
  const [seasonalEnabled] = useSeasonalOverlayEnabled();
  useCountUp(num, value, format);
  const up = (delta ?? 0) >= 0;

  return (
    <TiltCard maxTilt={3.5} className="min-w-0 rounded-xl">
    <div data-kpi className={cn(`kpi-${tone}`, "relative flex min-w-0 items-center justify-between gap-3 overflow-hidden rounded-xl border bg-card p-3 shadow-card transition-[box-shadow,border-color] duration-200 hover:border-primary/40 hover:shadow-md", seasonalEnabled && seasonalCardTint[tone])}>
      {seasonalEnabled && <KpiCornerFestiveAccent tone={tone} />}
      <div className="min-w-0">
        <div className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground"><Icon className={cn("kpi-icon h-7 w-7 shrink-0 rounded-md p-1.5")} aria-hidden /><span className="truncate">{label}</span></div>
        <div ref={num} className="mt-0.5 break-words text-lg font-semibold tabular-nums tracking-normal sm:text-xl">{format(value)}</div>
        <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-muted-foreground">
          {delta != null && Number.isFinite(delta) && (
            <span className={cn("inline-flex items-center font-semibold", up ? "text-teal-700 dark:text-teal-300" : "text-rose-700 dark:text-rose-300")}>
              {up ? <ArrowUpRight className="h-3 w-3" aria-hidden /> : <ArrowDownRight className="h-3 w-3" aria-hidden />}
              {Math.abs(Math.round(delta))}%<span className="sr-only"> {up ? "up" : "down"} on the previous 14 days</span>
            </span>
          )}
          <span className="truncate">{hint}</span>
        </div>
      </div>
      <div className={cn("shrink-0", toneText[tone])}>
        {series && series.length > 1 ? <div className="hidden w-24 sm:block"><Sparkline data={series} label={`${label}, last ${series.length} days`} /></div>
          : ring ? <Ring value={ring.value} size={40} stroke={4} label={ring.label} /> : null}
      </div>
    </div>
    </TiltCard>
  );
}
