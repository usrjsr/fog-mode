import { ArrowRight } from "lucide-react";
import { Card } from "@/components/shared/Card";
import { RiskIndicator } from "@/components/shared/RiskIndicator";
import type { BeforeAfterSummary } from "@/types/railwayNetwork";

interface BeforeAfterComparisonProps {
  comparison: BeforeAfterSummary;
}

export function BeforeAfterComparison({
  comparison,
}: BeforeAfterComparisonProps) {
  return (
    <Card>
      <div className="border-b border-border-subtle pb-3">
        <h3 className="text-base font-bold text-ink">
          Before vs After Simulation
        </h3>
        <p className="text-xs text-ink-muted">
          Illustrative calculation comparing baseline schedule with simulated
          disruptions.
        </p>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-border-subtle bg-slate-50 p-4">
          <p className="font-mono text-[11px] font-bold tracking-widest text-ink-muted uppercase">
            Before Simulation
          </p>
          <div className="mt-3 flex items-center justify-between gap-2">
            <div>
              <p className="text-xs text-ink-muted">Connection Margin</p>
              <p className="font-mono text-2xl font-bold tabular-nums text-ink">
                {comparison.originalMarginMinutes !== null
                  ? `${comparison.originalMarginMinutes}m`
                  : "N/A"}
              </p>
            </div>
            {comparison.originalRisk ? (
              <RiskIndicator level={comparison.originalRisk} />
            ) : null}
          </div>
          <p className="mt-3 font-mono text-xs text-ink-muted">
            Destination arrival: {comparison.originalDestinationArrival}
          </p>
        </div>

        <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-4">
          <p className="font-mono text-[11px] font-bold tracking-widest text-blue-800 uppercase">
            After Simulation
          </p>
          <div className="mt-3 flex items-center justify-between gap-2">
            <div>
              <p className="text-xs text-ink-muted">Updated Margin</p>
              <p className="font-mono text-2xl font-bold tabular-nums text-ink">
                {comparison.simulatedMarginMinutes !== null
                  ? `${comparison.simulatedMarginMinutes}m`
                  : "N/A"}
              </p>
            </div>
            {comparison.simulatedRisk ? (
              <RiskIndicator level={comparison.simulatedRisk} />
            ) : null}
          </div>
          <p className="mt-3 inline-flex items-center gap-1.5 font-mono text-xs text-ink">
            <span>
              Destination: {comparison.simulatedDestinationArrival}
            </span>
            {comparison.destinationArrivalDeltaMinutes > 0 ? (
              <span className="inline-flex items-center gap-0.5 rounded bg-amber-100 px-1.5 py-0.5 font-semibold text-amber-800">
                <ArrowRight className="h-3 w-3" aria-hidden="true" />+
                {comparison.destinationArrivalDeltaMinutes}m
              </span>
            ) : null}
          </p>
        </div>
      </div>
    </Card>
  );
}
