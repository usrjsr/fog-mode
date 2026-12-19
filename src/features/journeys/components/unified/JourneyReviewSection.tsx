import { AlertCircle, ArrowRight, CheckCircle2 } from "lucide-react";
import { Badge } from "@/components/shared/Badge";
import { Button } from "@/components/shared/Button";
import { Card } from "@/components/shared/Card";
import { RiskIndicator } from "@/components/shared/RiskIndicator";
import type { UnifiedJourneyAnalysis } from "@/features/journeys/services/unifiedJourneyService";

interface JourneyReviewSectionProps {
  journeyName: string;
  startStation: string;
  destinationStation: string;
  travelDate: string;
  analysis: UnifiedJourneyAnalysis;
  isEditing: boolean;
  formError: string | null;
  onConfirmSave: () => void;
}

export function JourneyReviewSection({
  journeyName,
  startStation,
  destinationStation,
  travelDate,
  analysis,
  isEditing,
  formError,
  onConfirmSave,
}: JourneyReviewSectionProps) {
  const canSubmit =
    analysis.legs.length > 0 && !analysis.hasInvalidConnections;

  return (
    <Card className="border-border-strong bg-surface/95">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border-subtle pb-4">
        <div>
          <p className="font-mono text-xs font-semibold tracking-widest text-primary uppercase">
            Review Journey
          </p>
          <h2 className="mt-1 text-lg font-semibold text-ink">
            {journeyName.trim() || "Untitled Journey"}
          </h2>
          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-ink-muted">
            <span className="font-medium text-ink">
              {startStation.trim() || "Starting station"}
            </span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="font-medium text-ink">
              {destinationStation.trim() || "Final destination"}
            </span>
            <span>·</span>
            <span className="font-mono">{travelDate || "Date pending"}</span>
          </div>
        </div>

        {analysis.overallRiskLevel ? (
          <div className="flex items-center gap-2">
            <span className="text-xs text-ink-muted">Overall Risk:</span>
            <RiskIndicator level={analysis.overallRiskLevel} />
          </div>
        ) : analysis.legs.length === 1 ? (
          <Badge variant="neutral">Single-Leg Direct</Badge>
        ) : null}
      </div>

      {analysis.legs.length === 0 ? (
        <p className="mt-4 text-sm text-ink-muted">
          Add at least one train leg above to review and save your journey.
        </p>
      ) : (
        <div className="mt-4 flex flex-col gap-4">
          <div className="grid gap-2 text-xs sm:grid-cols-3">
            <div className="rounded-lg border border-border-subtle bg-canvas/65 p-3">
              <p className="text-[11px] text-ink-muted">Train Legs</p>
              <p className="mt-0.5 font-mono text-base font-semibold text-ink">
                {analysis.legs.length}
              </p>
            </div>
            <div className="rounded-lg border border-border-subtle bg-canvas/65 p-3">
              <p className="text-[11px] text-ink-muted">Connecting Transfers</p>
              <p className="mt-0.5 font-mono text-base font-semibold text-ink">
                {analysis.connections.length}
              </p>
            </div>
            <div className="rounded-lg border border-border-subtle bg-canvas/65 p-3">
              <p className="text-[11px] text-ink-muted">Connection Status</p>
              <p className="mt-0.5 text-sm font-semibold text-ink">
                {analysis.hasInvalidConnections
                  ? "Needs correction"
                  : "All valid"}
              </p>
            </div>
          </div>

          {analysis.connections.length > 0 ? (
            <ul className="flex flex-col gap-2">
              {analysis.connections.map((conn) => (
                <li
                  key={`${conn.fromLegId}-${conn.toLegId}`}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border-subtle bg-canvas/55 px-3.5 py-2.5 text-xs"
                >
                  <span className="font-medium text-ink">
                    Connection {conn.connectionIndex + 1} ·{" "}
                    {conn.connectingStation}
                  </span>
                  {conn.risk ? (
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="font-mono text-ink-muted">
                        Buffer {conn.transferBufferMinutes}m · Margin{" "}
                        {conn.risk.remainingMarginMinutes}m
                      </span>
                      <RiskIndicator level={conn.risk.riskLevel} />
                    </div>
                  ) : (
                    <span className="text-red-700">{conn.error}</span>
                  )}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      )}

      {formError ? (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2 rounded-lg border border-risk-critical/50 bg-risk-critical/10 p-3 text-xs text-red-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{formError}</span>
        </div>
      ) : null}

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle pt-4">
        <span className="inline-flex items-center gap-1.5 text-xs text-ink-muted">
          <CheckCircle2 className="h-4 w-4 text-primary" aria-hidden="true" />
          Saved locally until AWS DynamoDB sync is enabled.
        </span>
        <Button size="lg" disabled={!canSubmit} onClick={onConfirmSave}>
          {isEditing ? "Save Journey Changes" : "Create Journey"}
        </Button>
      </div>
    </Card>
  );
}
