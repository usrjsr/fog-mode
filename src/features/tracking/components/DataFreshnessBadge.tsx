import { Clock } from "lucide-react";
import { evaluateDataFreshness } from "@/features/tracking/services/liveTrackingService";
import { cn } from "@/lib/utils/cn";

interface DataFreshnessBadgeProps {
  lastUpdatedIso: string | null | undefined;
}

const STYLE_BY_STATUS = {
  FRESH: "border-risk-safe/35 bg-risk-safe/12 text-emerald-700",
  AGING: "border-risk-moderate/35 bg-risk-moderate/12 text-amber-700",
  STALE: "border-risk-high/35 bg-risk-high/12 text-orange-700",
  UNKNOWN: "border-border-subtle bg-surface-elevated text-ink-muted",
} as const;

export function DataFreshnessBadge({
  lastUpdatedIso,
}: DataFreshnessBadgeProps) {
  const result = evaluateDataFreshness(lastUpdatedIso);

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium",
        STYLE_BY_STATUS[result.status]
      )}
    >
      <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span>{result.label}</span>
    </span>
  );
}
