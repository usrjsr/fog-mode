import { ShieldAlert } from "lucide-react";
import { Badge } from "@/components/shared/Badge";
import { Card } from "@/components/shared/Card";
import { RiskIndicator } from "@/components/shared/RiskIndicator";
import type { ConnectionRisk } from "@/features/risk-engine/types/riskEngine";
import type { ConfidenceLevel } from "@/types/risk";

interface ConnectionRiskCardProps {
  connectingStation: string;
  risk: ConnectionRisk;
  title?: string;
}

const CONFIDENCE_LABELS: Record<ConfidenceLevel, string> = {
  LOW: "Low confidence (demo)",
  MEDIUM: "Medium confidence (manual)",
  HIGH: "High confidence (verified)",
};

export function ConnectionRiskCard({
  connectingStation,
  risk,
  title,
}: ConnectionRiskCardProps) {
  return (
    <Card className="border-border-strong bg-canvas/75 p-4">
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-border-subtle pb-3">
        <div>
          <p className="font-mono text-[11px] font-medium tracking-widest text-ink-muted uppercase">
            {title ?? "Connection Risk"}
          </p>
          <p className="mt-0.5 text-sm font-semibold text-ink">
            {connectingStation}
          </p>
        </div>
        <RiskIndicator level={risk.riskLevel} />
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <div className="rounded-lg border border-border-subtle bg-surface/80 p-2.5 text-center">
          <p className="font-mono text-sm font-semibold tabular-nums text-ink">
            {risk.connectionGapMinutes}m
          </p>
          <p className="text-[11px] text-ink-muted">Gap</p>
        </div>
        <div className="rounded-lg border border-border-subtle bg-surface/80 p-2.5 text-center">
          <p className="font-mono text-sm font-semibold tabular-nums text-ink">
            {risk.remainingMarginMinutes}m
          </p>
          <p className="text-[11px] text-ink-muted">Margin</p>
        </div>
        <div className="rounded-lg border border-border-subtle bg-surface/80 p-2.5 text-center">
          <p className="font-mono text-sm font-semibold tabular-nums text-ink">
            {risk.maxTolerableDelayMinutes}m
          </p>
          <p className="text-[11px] text-ink-muted">Max delay</p>
        </div>
        <div className="rounded-lg border border-border-subtle bg-surface/80 p-2.5 text-center">
          <p className="font-mono text-sm font-semibold tabular-nums text-ink">
            {risk.riskScore}/100
          </p>
          <p className="text-[11px] text-ink-muted">Score</p>
        </div>
      </div>

      <p className="mt-3 text-xs leading-5 text-ink">{risk.explanation}</p>
      <p className="mt-1.5 text-xs leading-5 text-ink-muted">
        {risk.recommendation}
      </p>

      <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-border-subtle pt-3">
        <Badge variant={risk.confidence === "LOW" ? "demo" : "neutral"}>
          <ShieldAlert className="h-3 w-3" aria-hidden="true" />
          {CONFIDENCE_LABELS[risk.confidence]}
        </Badge>
        {risk.isOvernightConnection ? (
          <Badge variant="primary">Overnight Transfer</Badge>
        ) : null}
      </div>
    </Card>
  );
}
