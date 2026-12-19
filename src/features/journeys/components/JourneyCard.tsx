import {
  ArrowRight,
  Calendar,
  Clock,
  Eye,
  Pencil,
  SlidersHorizontal,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/shared/Badge";
import { ButtonLink } from "@/components/shared/Button";
import { Card } from "@/components/shared/Card";
import { RiskIndicator } from "@/components/shared/RiskIndicator";
import {
  formatLastUpdated,
  formatTrainSequence,
  type JourneyWithEvaluation,
} from "@/features/journeys/services/journeySummary";

interface JourneyCardProps {
  item: JourneyWithEvaluation;
  onDeleteRequest: (journeyId: string, journeyName: string) => void;
}

export function JourneyCard({ item, onDeleteRequest }: JourneyCardProps) {
  const { journey, evaluation } = item;
  const tightest = evaluation?.tightestConnection ?? null;
  const hasDemoData = journey.legs.some((leg) => leg.source === "DEMO");

  return (
    <Card className="flex flex-col justify-between gap-4 border-border-subtle bg-surface/95 p-5 transition-colors hover:border-border-strong">
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="truncate text-base font-semibold text-ink">
                {journey.name}
              </h3>
              {hasDemoData ? <Badge variant="demo">Demo</Badge> : null}
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-1.5 text-sm text-ink-muted">
              <span>{journey.startStation}</span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{journey.destinationStation}</span>
            </div>
          </div>

          {evaluation?.overallRiskLevel ? (
            <RiskIndicator level={evaluation.overallRiskLevel} />
          ) : (
            <Badge variant="neutral">Direct</Badge>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2 rounded-lg border border-border-subtle bg-canvas/65 p-3 text-xs sm:grid-cols-4">
          <div>
            <p className="text-[11px] text-ink-muted">Travel Date</p>
            <p className="mt-0.5 inline-flex items-center gap-1 font-mono text-ink">
              <Calendar className="h-3 w-3 text-primary" aria-hidden="true" />
              {journey.travelDate}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-ink-muted">Trains</p>
            <p className="mt-0.5 font-mono text-ink">
              {formatTrainSequence(journey)}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-ink-muted">Connecting At</p>
            <p className="mt-0.5 truncate text-ink">
              {tightest ? tightest.connectingStation : "No transfer"}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-ink-muted">Margin</p>
            <p className="mt-0.5 font-mono font-semibold tabular-nums text-ink">
              {tightest
                ? `${tightest.risk.remainingMarginMinutes > 0 ? "+" : ""}${tightest.risk.remainingMarginMinutes} min`
                : "N/A"}
            </p>
          </div>
        </div>

        {tightest ? (
          <p className="text-xs leading-5 text-ink-muted">
            {tightest.risk.explanation}
          </p>
        ) : item.evaluationError ? (
          <p className="text-xs leading-5 text-red-700">
            {item.evaluationError}
          </p>
        ) : (
          <p className="text-xs leading-5 text-ink-muted">
            Single-leg itinerary with no intermediate connection transfer.
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle pt-3">
        <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-ink-muted">
          <Clock className="h-3 w-3" aria-hidden="true" />
          Updated {formatLastUpdated(journey.updatedAt)}
        </span>

        <div className="flex flex-wrap items-center gap-1.5">
          <ButtonLink href={`/journeys/${journey.id}`} variant="secondary" size="sm">
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            Details
          </ButtonLink>
          <ButtonLink
            href={`/simulator?journey=${encodeURIComponent(journey.id)}`}
            variant="ghost"
            size="sm"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            Simulate
          </ButtonLink>
          <ButtonLink
            href={`/journeys/new?edit=${encodeURIComponent(journey.id)}`}
            variant="ghost"
            size="sm"
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            Edit
          </ButtonLink>
          <button
            type="button"
            onClick={() => onDeleteRequest(journey.id, journey.name)}
            aria-label={`Delete ${journey.name}`}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-risk-critical/12 hover:text-red-700"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </Card>
  );
}
