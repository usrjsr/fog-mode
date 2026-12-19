import { AlertTriangle, CheckCircle2, Clock, TrainFront } from "lucide-react";
import { Card } from "@/components/shared/Card";
import type { SimulationOutcome } from "@/types/railwayNetwork";

interface SimulationInsightsPanelProps {
  outcome: SimulationOutcome;
}

export function SimulationInsightsPanel({
  outcome,
}: SimulationInsightsPanelProps) {
  const recommendedRoute = outcome.afterNetwork.routes.find(
    (route) => route.isRecommendedAlternative
  );

  return (
    <Card>
      <div className="border-b border-border-subtle pb-3">
        <h3 className="text-base font-bold text-ink">Simulation Insights</h3>
        <p className="text-xs text-ink-muted">
          Deterministic impact summary generated from the Connection Risk
          Engine.
        </p>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-lg border border-border-subtle bg-slate-50 p-3">
          <p className="flex items-center gap-1 text-[11px] text-ink-muted">
            <TrainFront className="h-3 w-3 text-primary" aria-hidden="true" />
            Affected Trains
          </p>
          <p className="mt-1 font-mono text-xl font-bold text-ink">
            {outcome.affectedTrainsCount}
          </p>
        </div>

        <div className="rounded-lg border border-border-subtle bg-slate-50 p-3">
          <p className="flex items-center gap-1 text-[11px] text-ink-muted">
            <AlertTriangle className="h-3 w-3 text-amber-600" aria-hidden="true" />
            Risky Connections
          </p>
          <p className="mt-1 font-mono text-xl font-bold text-amber-700">
            {outcome.riskyConnectionsCount}
          </p>
        </div>

        <div className="rounded-lg border border-border-subtle bg-slate-50 p-3">
          <p className="flex items-center gap-1 text-[11px] text-ink-muted">
            <AlertTriangle className="h-3 w-3 text-red-600" aria-hidden="true" />
            Likely Missed
          </p>
          <p className="mt-1 font-mono text-xl font-bold text-red-700">
            {outcome.missedConnectionsCount}
          </p>
        </div>

        <div className="rounded-lg border border-border-subtle bg-slate-50 p-3">
          <p className="flex items-center gap-1 text-[11px] text-ink-muted">
            <Clock className="h-3 w-3 text-primary" aria-hidden="true" />
            Max Delay
          </p>
          <p className="mt-1 font-mono text-xl font-bold text-ink">
            {outcome.totalEstimatedDelayMinutes}m
          </p>
        </div>
      </div>

      <div className="mt-4 rounded-lg border border-border-subtle bg-slate-50 p-3.5 text-xs leading-5 text-ink">
        {outcome.explanation}
      </div>

      {recommendedRoute ? (
        <div className="mt-3 flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
          <div>
            <p className="font-semibold">
              Recommended Backup: {recommendedRoute.routeName}
            </p>
            <p className="mt-0.5 text-emerald-800">
              Demo alternative route ({recommendedRoute.durationLabel}) avoids
              tight transfer risk when primary corridor fog intensifies.
            </p>
          </div>
        </div>
      ) : null}
    </Card>
  );
}
