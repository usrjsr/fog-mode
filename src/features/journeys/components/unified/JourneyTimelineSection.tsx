import { useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Clock,
  Pencil,
  Plus,
  TrainFront,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/shared/Badge";
import { Button } from "@/components/shared/Button";
import { Card } from "@/components/shared/Card";
import { RiskIndicator } from "@/components/shared/RiskIndicator";
import { ManualLegPanel } from "@/features/journeys/components/unified/ManualLegPanel";
import type { UnifiedJourneyAnalysis } from "@/features/journeys/services/unifiedJourneyService";
import type { JourneyLeg } from "@/types/journey";
import type { DataSource } from "@/types/risk";

interface JourneyTimelineSectionProps {
  analysis: UnifiedJourneyAnalysis;
  defaultJourneyDate: string;
  onUpdateLeg: (updated: JourneyLeg) => void;
  onRemoveLeg: (legId: string) => void;
  onBufferChange: (legId: string, minutes: number) => void;
  onAddAnotherTrain: () => void;
}

const SOURCE_BADGE_LABEL: Record<DataSource, string> = {
  MANUAL: "Manual",
  DEMO: "Demo Sample",
  THIRD_PARTY_LIVE: "Third-Party Live",
  VERIFIED_EXTERNAL: "Verified External",
};

export function JourneyTimelineSection({
  analysis,
  defaultJourneyDate,
  onUpdateLeg,
  onRemoveLeg,
  onBufferChange,
  onAddAnotherTrain,
}: JourneyTimelineSectionProps) {
  const [editingLegId, setEditingLegId] = useState<string | null>(null);

  if (analysis.legs.length === 0) {
    return null;
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-ink">
            Added Trains ({analysis.legs.length})
          </h2>
          <p className="text-xs text-ink-muted">
            Connections between consecutive legs are validated and scored
            automatically.
          </p>
        </div>
        <Button variant="secondary" size="sm" onClick={onAddAnotherTrain}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Another Train
        </Button>
      </div>

      <ol className="flex flex-col gap-3">
        {analysis.legs.map((leg, index) => {
          const connection = analysis.connections[index];
          const isEditing = editingLegId === leg.id;

          return (
            <li key={leg.id} className="flex flex-col gap-3">
              <Card className="border-border-strong/80 bg-surface/95 p-4 sm:p-5">
                {isEditing ? (
                  <div className="flex flex-col gap-3">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-semibold text-primary uppercase">
                        Editing Leg {index + 1}
                      </span>
                    </div>
                    <ManualLegPanel
                      defaultJourneyDate={defaultJourneyDate}
                      suggestedDepartureStation={leg.departureStation}
                      nextLegSequence={index + 1}
                      editingLeg={leg}
                      onSaveLeg={(updated) => {
                        onUpdateLeg(updated);
                        setEditingLegId(null);
                      }}
                      onCancel={() => setEditingLegId(null)}
                    />
                  </div>
                ) : (
                  <div className="flex flex-col gap-3">
                    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border-subtle pb-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-primary/35 bg-primary/15 text-primary">
                          <TrainFront className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs font-semibold text-primary">
                              Leg {index + 1} · {leg.trainNumber}
                            </span>
                            <Badge
                              variant={leg.source === "DEMO" ? "demo" : "neutral"}
                            >
                              {SOURCE_BADGE_LABEL[leg.source]}
                            </Badge>
                            {leg.pnrMasked ? (
                              <Badge variant="neutral">
                                PNR {leg.pnrMasked}
                              </Badge>
                            ) : null}
                          </div>
                          <p className="mt-0.5 text-sm font-semibold text-ink">
                            {leg.trainName}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setEditingLegId(leg.id)}
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          Edit
                        </Button>
                        <button
                          type="button"
                          onClick={() => onRemoveLeg(leg.id)}
                          aria-label={`Remove leg ${index + 1}`}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-risk-critical/12 hover:text-red-700"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-3 sm:items-center">
                      <div>
                        <p className="text-sm font-medium text-ink">
                          {leg.departureStation}
                          {leg.departureStationCode
                            ? ` (${leg.departureStationCode})`
                            : ""}
                        </p>
                        <p className="font-mono text-xs tabular-nums text-ink-muted">
                          Dep {leg.departureTime}
                          {leg.departureDayOffset > 0
                            ? ` (+${leg.departureDayOffset}d)`
                            : ""}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 text-xs text-ink-muted sm:justify-center">
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        <span className="font-mono">
                          {leg.estimatedDelayMinutes > 0
                            ? `+${leg.estimatedDelayMinutes}m delay`
                            : "Scheduled"}
                        </span>
                      </div>

                      <div className="sm:text-right">
                        <p className="text-sm font-medium text-ink">
                          {leg.arrivalStation}
                          {leg.arrivalStationCode
                            ? ` (${leg.arrivalStationCode})`
                            : ""}
                        </p>
                        <p className="font-mono text-xs tabular-nums text-ink-muted">
                          Arr {leg.arrivalTime}
                          {leg.arrivalDayOffset > 0
                            ? ` (+${leg.arrivalDayOffset}d)`
                            : ""}
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </Card>

              {connection ? (
                connection.risk ? (
                  <div className="rounded-xl border border-border-strong bg-canvas/75 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs">
                        <Clock
                          className="h-4 w-4 text-primary"
                          aria-hidden="true"
                        />
                        <span className="font-semibold text-ink">
                          Transfer at {connection.connectingStation}
                        </span>
                      </div>
                      <RiskIndicator level={connection.risk.riskLevel} />
                    </div>

                    <div className="mt-3 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
                      <div className="rounded-lg border border-border-subtle bg-surface/80 px-3 py-2">
                        <p className="text-[11px] text-ink-muted">
                          Scheduled Gap
                        </p>
                        <p className="font-mono font-semibold tabular-nums text-ink">
                          {connection.risk.connectionGapMinutes}m
                        </p>
                      </div>
                      <div className="rounded-lg border border-border-subtle bg-surface/80 px-3 py-2">
                        <label
                          htmlFor={`buffer-${leg.id}`}
                          className="block text-[11px] text-ink-muted"
                        >
                          Transfer Buffer
                        </label>
                        <input
                          id={`buffer-${leg.id}`}
                          type="number"
                          min={0}
                          max={180}
                          value={connection.transferBufferMinutes}
                          onChange={(event) => {
                            const val = Number(event.target.value);
                            onBufferChange(
                              leg.id,
                              Number.isFinite(val) && val >= 0 ? val : 0
                            );
                          }}
                          className="mt-0.5 w-20 rounded border border-border-strong bg-canvas px-2 py-0.5 font-mono text-xs font-semibold tabular-nums text-ink"
                        />
                      </div>
                      <div className="rounded-lg border border-border-subtle bg-surface/80 px-3 py-2">
                        <p className="text-[11px] text-ink-muted">
                          Remaining Margin
                        </p>
                        <p className="font-mono font-semibold tabular-nums text-ink">
                          {connection.risk.remainingMarginMinutes}m
                        </p>
                      </div>
                      <div className="rounded-lg border border-border-subtle bg-surface/80 px-3 py-2">
                        <p className="text-[11px] text-ink-muted">Risk Score</p>
                        <p className="font-mono font-semibold tabular-nums text-ink">
                          {connection.risk.riskScore}/100
                        </p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 rounded-xl border border-risk-critical/50 bg-risk-critical/10 p-4 text-xs text-red-800"
                  >
                    <AlertTriangle
                      className="mt-0.5 h-4 w-4 shrink-0"
                      aria-hidden="true"
                    />
                    <div>
                      <p className="font-semibold">
                        Invalid Connection Between Leg {index + 1} and Leg{" "}
                        {index + 2}
                      </p>
                      <p className="mt-0.5 text-red-800">
                        {connection.error}
                      </p>
                    </div>
                  </div>
                )
              ) : null}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
