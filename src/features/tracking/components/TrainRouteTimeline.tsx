import { CheckCircle2, Circle, Navigation } from "lucide-react";
import { Badge } from "@/components/shared/Badge";
import { Card } from "@/components/shared/Card";
import { cn } from "@/lib/utils/cn";
import type { NormalizedLiveStop } from "@/types/railway";

interface TrainRouteTimelineProps {
  stops: readonly NormalizedLiveStop[];
  currentStationCode: string | null;
  nextStopStationCode: string | null;
}

export function TrainRouteTimeline({
  stops,
  currentStationCode,
  nextStopStationCode,
}: TrainRouteTimelineProps) {
  if (stops.length === 0) {
    return (
      <Card className="p-5 text-sm text-ink-muted">
        Stop-by-stop live data was not returned by the provider for this run.
      </Card>
    );
  }

  return (
    <Card>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle pb-3">
        <h3 className="text-base font-semibold text-ink">
          Live Route Timeline ({stops.length} stops)
        </h3>
        <div className="flex flex-wrap items-center gap-3 text-[11px] text-ink-muted">
          <span className="inline-flex items-center gap-1">
            <CheckCircle2 className="h-3.5 w-3.5 text-risk-safe" aria-hidden="true" />
            Passed
          </span>
          <span className="inline-flex items-center gap-1">
            <Navigation className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
            Current / Next
          </span>
          <span className="inline-flex items-center gap-1">
            <Circle className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
            Upcoming
          </span>
        </div>
      </div>

      <ol className="flex flex-col gap-3">
        {stops.map((stop) => {
          const isCurrent =
            currentStationCode !== null &&
            stop.stationCode.toUpperCase() === currentStationCode.toUpperCase();
          const isNext =
            !stop.departed &&
            nextStopStationCode !== null &&
            stop.stationCode.toUpperCase() === nextStopStationCode.toUpperCase();

          return (
            <li
              key={`${stop.stationCode}-${stop.scheduledArrivalTime}-${stop.scheduledDepartureTime}`}
              className={cn(
                "flex flex-col gap-2 rounded-lg border p-3.5 sm:flex-row sm:items-center sm:justify-between",
                isCurrent || isNext
                  ? "border-primary/60 bg-primary/10"
                  : stop.departed
                    ? "border-border-subtle bg-canvas/50 opacity-80"
                    : "border-border-subtle bg-canvas/75"
              )}
            >
              <div className="flex items-start gap-3">
                <span className="mt-0.5 shrink-0">
                  {stop.departed ? (
                    <CheckCircle2
                      className="h-4 w-4 text-risk-safe"
                      aria-hidden="true"
                    />
                  ) : isCurrent || isNext ? (
                    <Navigation
                      className="h-4 w-4 text-primary"
                      aria-hidden="true"
                    />
                  ) : (
                    <Circle
                      className="h-4 w-4 text-ink-muted"
                      aria-hidden="true"
                    />
                  )}
                </span>

                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-ink">
                      {stop.stationName ?? stop.stationCode}
                    </span>
                    <span className="font-mono text-xs text-ink-muted">
                      {stop.stationCode}
                    </span>
                    {stop.platform ? (
                      <Badge variant="neutral">PF {stop.platform}</Badge>
                    ) : null}
                    {isNext ? <Badge variant="primary">Next Stop</Badge> : null}
                  </div>
                  <p className="mt-0.5 text-[11px] text-ink-muted">
                    {stop.isEstimated ? "Estimated (ETA)" : "Reported"}
                    {stop.distanceKm !== null
                      ? ` · ${Math.round(stop.distanceKm)} km`
                      : ""}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4 pl-7 font-mono text-xs tabular-nums sm:pl-0">
                <div>
                  <p className="text-[10px] text-ink-muted uppercase">Arr</p>
                  <p className="text-ink">
                    {stop.actualArrivalTime || stop.scheduledArrivalTime || "--:--"}
                  </p>
                  {stop.actualArrivalTime &&
                  stop.scheduledArrivalTime &&
                  stop.actualArrivalTime !== stop.scheduledArrivalTime ? (
                    <p className="text-[10px] text-ink-muted line-through">
                      {stop.scheduledArrivalTime}
                    </p>
                  ) : null}
                </div>
                <div>
                  <p className="text-[10px] text-ink-muted uppercase">Dep</p>
                  <p className="text-ink">
                    {stop.actualDepartureTime || stop.scheduledDepartureTime || "--:--"}
                  </p>
                </div>
                <span
                  className={cn(
                    "rounded-md border px-2 py-0.5 text-[11px] font-semibold",
                    stop.delayInArrivalMinutes > 0
                      ? "border-risk-moderate/35 bg-risk-moderate/12 text-amber-800"
                      : "border-risk-safe/35 bg-risk-safe/12 text-emerald-700"
                  )}
                >
                  {stop.delayInArrivalMinutes > 0
                    ? `+${stop.delayInArrivalMinutes}m`
                    : "0m"}
                </span>
              </div>
            </li>
          );
        })}
      </ol>
    </Card>
  );
}
