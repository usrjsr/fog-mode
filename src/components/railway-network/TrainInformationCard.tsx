import { Clock, MapPin, TrainFront, X } from "lucide-react";
import { Badge } from "@/components/shared/Badge";
import { DataFreshnessBadge } from "@/features/tracking/components/DataFreshnessBadge";
import type {
  TrainLivePosition,
  TrainPositionStatus,
} from "@/types/railwayNetwork";

interface TrainInformationCardProps {
  train: TrainLivePosition;
  onClose: () => void;
}

const STATUS_LABELS: Record<TrainPositionStatus, string> = {
  ON_TIME: "On Time",
  DELAYED: "Delayed",
  RUNNING: "Running",
  HALTED: "Halted",
  POSITION_UNAVAILABLE: "Position Unavailable",
};

const SOURCE_LABELS = {
  MANUAL: "Manual Entry",
  DEMO: "Demo Sample",
  THIRD_PARTY_LIVE: "Third-Party Live",
  VERIFIED_EXTERNAL: "Verified External",
} as const;

export function TrainInformationCard({
  train,
  onClose,
}: TrainInformationCardProps) {
  return (
    <div
      role="region"
      aria-label={`Train ${train.trainNumber} details`}
      className="rounded-xl border border-slate-300 bg-surface p-4 text-ink shadow-lg"
    >
      <div className="flex items-start justify-between gap-3 border-b border-border-subtle pb-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 font-mono text-xs font-bold text-primary">
              <TrainFront className="h-3.5 w-3.5" aria-hidden="true" />
              TRAIN {train.trainNumber}
            </span>
            <Badge variant={train.dataSource === "DEMO" ? "demo" : "primary"}>
              {STATUS_LABELS[train.status]}
            </Badge>
          </div>
          <p className="mt-1 truncate text-sm font-bold text-ink">
            {train.trainName}
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close train information"
          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-ink-muted hover:bg-surface-elevated hover:text-ink"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <div className="mt-3 grid gap-2.5 text-xs sm:grid-cols-2">
        <div className="rounded-lg bg-slate-50 p-2.5">
          <p className="text-[11px] text-ink-muted">Current Location</p>
          <p className="mt-0.5 inline-flex items-center gap-1 font-semibold text-ink">
            <MapPin className="h-3 w-3 text-primary" aria-hidden="true" />
            {train.currentStation
              ? `${train.currentStation}${train.currentStationCode ? ` (${train.currentStationCode})` : ""}`
              : "Unavailable"}
          </p>
        </div>

        <div className="rounded-lg bg-slate-50 p-2.5">
          <p className="text-[11px] text-ink-muted">Next Station</p>
          <p className="mt-0.5 font-semibold text-ink">
            {train.nextStation
              ? `${train.nextStation}${train.nextStationCode ? ` (${train.nextStationCode})` : ""}`
              : "Unavailable"}
          </p>
        </div>

        <div className="rounded-lg bg-slate-50 p-2.5">
          <p className="text-[11px] text-ink-muted">Scheduled Arrival</p>
          <p className="mt-0.5 font-mono font-semibold text-ink">
            {train.scheduledArrival}
          </p>
        </div>

        <div className="rounded-lg bg-slate-50 p-2.5">
          <p className="text-[11px] text-ink-muted">Estimated Arrival</p>
          <p className="mt-0.5 font-mono font-semibold text-ink">
            {train.estimatedArrival ?? "Unavailable"}
          </p>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle pt-2.5 text-[11px]">
        <span
          className={`font-mono font-semibold ${
            train.delayMinutes > 0 ? "text-amber-700" : "text-emerald-700"
          }`}
        >
          Delay: {train.delayMinutes} min
        </span>
        <span className="inline-flex items-center gap-1 text-ink-muted">
          <Clock className="h-3 w-3" aria-hidden="true" />
          {train.lastUpdatedAt ?? "Not refreshed"}
        </span>
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-2">
        <Badge variant="neutral">{SOURCE_LABELS[train.dataSource]}</Badge>
        {train.lastUpdatedAt && train.dataSource === "THIRD_PARTY_LIVE" ? (
          <DataFreshnessBadge lastUpdatedIso={train.lastUpdatedAt} />
        ) : null}
      </div>
    </div>
  );
}
