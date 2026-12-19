import { ArrowRight, MapPin, Radio } from "lucide-react";
import { Badge } from "@/components/shared/Badge";
import { Card } from "@/components/shared/Card";
import { DataFreshnessBadge } from "@/features/tracking/components/DataFreshnessBadge";
import { RefreshStatusButton } from "@/features/tracking/components/RefreshStatusButton";
import type { LiveRunningStatus } from "@/types/journey";
import type { NormalizedLiveStatus } from "@/types/railway";

interface TrainStatusHeaderProps {
  status: NormalizedLiveStatus;
  loading: boolean;
  onRefresh: () => void;
}

const RUNNING_LABELS: Record<LiveRunningStatus, string> = {
  RUNNING: "Running",
  NOT_STARTED: "Not Started",
  COMPLETED: "Arrived at Destination",
  CANCELLED: "Cancelled",
  UNKNOWN: "Status Unknown",
};

export function TrainStatusHeader({
  status,
  loading,
  onRefresh,
}: TrainStatusHeaderProps) {
  const isDelayed = status.delayMinutes > 0;

  return (
    <Card className="border-border-strong bg-surface/95">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border-subtle pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="primary">
              <Radio className="h-3 w-3" aria-hidden="true" />
              {RUNNING_LABELS[status.runningStatus]}
            </Badge>
            <DataFreshnessBadge lastUpdatedIso={status.lastUpdatedIso} />
            <Badge variant="demo">Third-Party: {status.providerLabel}</Badge>
          </div>
          <h2 className="mt-2.5 text-xl font-semibold text-ink sm:text-2xl">
            {status.trainNumber} · {status.trainName}
          </h2>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-ink-muted">
            <span className="font-mono text-ink">
              {status.sourceStationCode || "Origin"}
            </span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="font-mono text-ink">
              {status.destinationStationCode || "Destination"}
            </span>
            <span>· Start date {status.startDate}</span>
          </div>
        </div>

        <RefreshStatusButton loading={loading} onRefresh={onRefresh} />
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <div className="rounded-lg border border-border-subtle bg-canvas/70 p-3.5">
          <p className="text-[11px] font-medium tracking-wide text-ink-muted uppercase">
            Current Position
          </p>
          <p className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-ink">
            <MapPin className="h-4 w-4 text-primary" aria-hidden="true" />
            {status.currentStationName ??
              status.currentStationCode ??
              "Not reported yet"}
          </p>
          {status.nextStopStationCode ? (
            <p className="mt-0.5 text-[11px] text-ink-muted">
              Next scheduled stop:{" "}
              <span className="font-mono text-ink">
                {status.nextStopStationCode}
              </span>
            </p>
          ) : null}
        </div>

        <div className="rounded-lg border border-border-subtle bg-canvas/70 p-3.5">
          <p className="text-[11px] font-medium tracking-wide text-ink-muted uppercase">
            Current Delay
          </p>
          <p
            className={`mt-1 font-mono text-xl font-semibold tabular-nums ${
              isDelayed ? "text-amber-700" : "text-emerald-700"
            }`}
          >
            {isDelayed ? `+${status.delayMinutes} min` : "On time"}
          </p>
        </div>

        <div className="rounded-lg border border-border-subtle bg-canvas/70 p-3.5">
          <p className="text-[11px] font-medium tracking-wide text-ink-muted uppercase">
            Last Provider Update
          </p>
          <p className="mt-1 font-mono text-sm font-semibold text-ink">
            {status.lastUpdatedLabel}
          </p>
          <p className="mt-0.5 text-[11px] text-ink-muted">
            Manual refresh only (no auto-polling)
          </p>
        </div>
      </div>
    </Card>
  );
}
