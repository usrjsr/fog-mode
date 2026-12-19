"use client";

import { useState } from "react";
import { AlertTriangle, ArrowRight, ChevronDown, Clock, TrainFront } from "lucide-react";
import { Card } from "@/components/shared/Card";
import { RiskIndicator } from "@/components/shared/RiskIndicator";
import { cn } from "@/lib/utils/cn";
import type { RailwayNetworkModel } from "@/types/railwayNetwork";
import type { RiskLevel } from "@/types/risk";

interface JourneyConnectionTimelineProps {
  network: RailwayNetworkModel;
}

const BRIDGE_STYLE_BY_RISK: Record<RiskLevel, string> = {
  SAFE: "border-emerald-300 bg-emerald-50 text-emerald-900",
  MODERATE: "border-amber-300 bg-amber-50 text-amber-900",
  HIGH: "border-orange-300 bg-orange-50 text-orange-900",
  CRITICAL: "border-red-400 bg-red-50 text-red-900",
};

export function JourneyConnectionTimeline({
  network,
}: JourneyConnectionTimelineProps) {
  const [expandedConnId, setExpandedConnId] = useState<string | null>(null);

  if (network.routes.length === 0) {
    return null;
  }

  const trainByRoute = new Map(
    network.trains.map((train) => [train.routeId, train])
  );

  return (
    <Card>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle pb-3">
        <div>
          <h3 className="text-base font-bold text-ink">
            Journey Connection Timeline
          </h3>
          <p className="text-xs text-ink-muted">
            Click any connection bridge to inspect arrival, buffer, and margin
            details.
          </p>
        </div>
        {network.overallRiskLevel ? (
          <RiskIndicator level={network.overallRiskLevel} />
        ) : null}
      </div>

      <ol className="flex flex-col gap-3">
        {network.routes.map((route, index) => {
          const train = trainByRoute.get(route.routeId);
          const firstStation = route.stations[0];
          const lastStation = route.stations[route.stations.length - 1];
          const connection = network.connections[index];
          const isExpanded = connection && expandedConnId === connection.id;
          const isCritical =
            connection?.risk?.riskLevel === "CRITICAL" || connection?.cancelled;

          return (
            <li key={route.routeId} className="flex flex-col gap-3">
              <div className="flex overflow-hidden rounded-xl border border-border-subtle bg-slate-50">
                <div
                  className="w-1.5 shrink-0"
                  style={{ backgroundColor: route.color }}
                />
                <div className="flex flex-1 flex-col gap-2 p-3.5 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 font-mono text-xs font-bold text-primary">
                        <TrainFront className="h-3.5 w-3.5" aria-hidden="true" />
                        Train {route.trainNumber}
                      </span>
                      <span className="text-xs font-semibold text-ink">
                        {route.trainName}
                      </span>
                      {train && train.delayMinutes > 0 ? (
                        <span className="rounded bg-amber-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-amber-800">
                          +{train.delayMinutes}m delay
                        </span>
                      ) : null}
                    </div>

                    <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-ink-muted">
                      <span className="font-semibold text-ink">
                        {firstStation?.stationName ?? "Origin"}
                      </span>
                      <span className="font-mono">
                        ({train?.scheduledDeparture ?? firstStation?.scheduledDeparture ?? "--:--"})
                      </span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      <span className="font-semibold text-ink">
                        {lastStation?.stationName ?? "Destination"}
                      </span>
                      <span className="font-mono">
                        ({train?.estimatedArrival ?? train?.scheduledArrival ?? lastStation?.scheduledArrival ?? "--:--"})
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 font-mono text-xs text-ink-muted">
                    <span>Duration: {route.durationLabel}</span>
                    {train?.currentStation ? (
                      <span className="text-primary">
                        At: {train.currentStation}
                      </span>
                    ) : null}
                  </div>
                </div>
              </div>

              {connection ? (
                <div className="pl-3 sm:pl-6">
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedConnId((prev) =>
                        prev === connection.id ? null : connection.id
                      )
                    }
                    aria-expanded={Boolean(isExpanded)}
                    className={cn(
                      "flex w-full flex-col gap-2 rounded-xl border p-3 text-left transition-colors sm:flex-row sm:items-center sm:justify-between",
                      connection.risk
                        ? BRIDGE_STYLE_BY_RISK[connection.risk.riskLevel]
                        : "border-border-subtle bg-slate-50 text-ink",
                      isCritical ? "motion-safe:animate-pulse" : ""
                    )}
                  >
                    <div className="flex items-center gap-2 text-xs">
                      {isCritical ? (
                        <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                      ) : (
                        <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
                      )}
                      <span className="font-semibold">
                        Connection at {connection.connectingStation} (
                        {connection.connectingStationCode})
                      </span>
                      <span className="font-mono">
                        · Margin:{" "}
                        {connection.risk
                          ? `${connection.risk.remainingMarginMinutes}m`
                          : "N/A"}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      {connection.risk ? (
                        <RiskIndicator level={connection.risk.riskLevel} />
                      ) : null}
                      <ChevronDown
                        className={cn(
                          "h-4 w-4 transition-transform",
                          isExpanded ? "rotate-180" : ""
                        )}
                        aria-hidden="true"
                      />
                    </div>
                  </button>

                  {isExpanded && connection.risk ? (
                    <div className="mt-2 rounded-xl border border-border-subtle bg-surface p-4 text-xs shadow-xs">
                      <div className="grid gap-2 sm:grid-cols-4">
                        <div>
                          <p className="text-ink-muted">Prev. Est. Arrival</p>
                          <p className="font-mono font-semibold text-ink">
                            {connection.previousEstimatedArrival ??
                              connection.previousScheduledArrival}
                          </p>
                        </div>
                        <div>
                          <p className="text-ink-muted">Next Departure</p>
                          <p className="font-mono font-semibold text-ink">
                            {connection.nextScheduledDeparture}
                          </p>
                        </div>
                        <div>
                          <p className="text-ink-muted">Transfer Buffer</p>
                          <p className="font-mono font-semibold text-ink">
                            {connection.transferBufferMinutes} min
                          </p>
                        </div>
                        <div>
                          <p className="text-ink-muted">Remaining Margin</p>
                          <p className="font-mono font-semibold text-ink">
                            {connection.risk.remainingMarginMinutes} min
                          </p>
                        </div>
                      </div>
                      <p className="mt-3 text-ink">
                        {connection.risk.explanation}
                      </p>
                      <p className="mt-1 text-ink-muted">
                        {connection.risk.recommendation}
                      </p>
                    </div>
                  ) : null}
                </div>
              ) : null}
            </li>
          );
        })}
      </ol>
    </Card>
  );
}
