import { AlertTriangle, CheckCircle2, ClockAlert, OctagonAlert } from "lucide-react";
import { RISK_BAND_BY_LEVEL } from "@/lib/config/risk";
import { cn } from "@/lib/utils/cn";
import type { RiskLevel } from "@/types/risk";

interface RiskIndicatorProps {
  level: RiskLevel;
  showLabel?: boolean;
  className?: string;
}

const RISK_STYLE_MAP: Record<RiskLevel, string> = {
  SAFE: "border-emerald-200 bg-emerald-50 text-emerald-800",
  MODERATE: "border-amber-200 bg-amber-50 text-amber-800",
  HIGH: "border-orange-200 bg-orange-50 text-orange-800",
  CRITICAL: "border-red-200 bg-red-50 text-red-800",
};

const RISK_ICON_MAP = {
  SAFE: CheckCircle2,
  MODERATE: ClockAlert,
  HIGH: AlertTriangle,
  CRITICAL: OctagonAlert,
} as const;

export function RiskIndicator({
  level,
  showLabel = true,
  className,
}: RiskIndicatorProps) {
  const band = RISK_BAND_BY_LEVEL[level];
  const Icon = RISK_ICON_MAP[level];

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold",
        RISK_STYLE_MAP[level],
        className
      )}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      {showLabel ? <span>{band.label}</span> : null}
    </span>
  );
}
