"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Clock,
  Loader2,
  Pencil,
  RefreshCw,
  Route,
  SlidersHorizontal,
  TrainFront,
  Trash2,
} from "lucide-react";
import { ConnectionRiskCard } from "@/components/journey/ConnectionRiskCard";
import { Badge } from "@/components/shared/Badge";
import { Button, ButtonLink } from "@/components/shared/Button";
import { Card } from "@/components/shared/Card";
import { EmptyState } from "@/components/shared/EmptyState";
import { Modal } from "@/components/shared/Modal";
import { RiskIndicator } from "@/components/shared/RiskIndicator";
import { JourneyConnectionTimeline } from "@/components/railway-network/JourneyConnectionTimeline";
import { RailwayNetworkVisualization } from "@/components/railway-network/RailwayNetworkVisualization";
import { AlternativeConnectionsSection } from "@/features/journeys/components/AlternativeConnectionsSection";
import { useLocalJourneys } from "@/features/journeys/hooks/useLocalJourneys";
import {
  enrichJourneyWithRisk,
  formatLastUpdated,
} from "@/features/journeys/services/journeySummary";
import { buildNetworkFromJourney } from "@/features/simulation/services/railwayNetworkService";
import { DataFreshnessBadge } from "@/features/tracking/components/DataFreshnessBadge";
import { applyLiveStatusToLeg } from "@/features/tracking/services/liveTrackingService";
import { defaultLokoProvider } from "@/infrastructure/adapters/lokoRailwayProvider";
import { localNotificationStorage } from "@/lib/storage/localNotificationStorage";
import type { JourneyLeg } from "@/types/journey";

interface JourneyDetailClientProps {
  journeyId: string;
}

const SOURCE_LABELS = {
  MANUAL: "Manual",
  DEMO: "Demo",
  THIRD_PARTY_LIVE: "Third-Party Live",
  VERIFIED_EXTERNAL: "Verified",
} as const;

export function JourneyDetailClient({ journeyId }: JourneyDetailClientProps) {
  const router = useRouter();
  const { journeys, saveJourney, deleteJourney, refreshJourneys } =
    useLocalJourneys();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [refreshingLegId, setRefreshingLegId] = useState<string | null>(null);
  const [legError, setLegError] = useState<string | null>(null);

  const journey = useMemo(
    () => journeys.find((item) => item.id === journeyId) ?? null,
    [journeys, journeyId]
  );

  const enriched = useMemo(
    () => (journey ? enrichJourneyWithRisk(journey) : null),
    [journey]
  );

  const networkModel = useMemo(
    () => (journey ? buildNetworkFromJourney(journey) : null),
    [journey]
  );

  if (!journey || !enriched) {
    return (
      <EmptyState
        icon={<Route className="h-5 w-5" aria-hidden="true" />}
        title="Journey not found"
        description="This journey may have been deleted or only exists in another browser session."
        action={
          <div className="flex flex-wrap items-center justify-center gap-2">
            <ButtonLink href="/dashboard" size="sm">
              Back to Dashboard
            </ButtonLink>
            <ButtonLink href="/journeys/new" variant="secondary" size="sm">
              Create Journey
            </ButtonLink>
          </div>
        }
      />
    );
  }

  const hasDemoData = journey.legs.some((leg) => leg.source === "DEMO");

  async function handleConfirmDelete() {
    const res = await deleteJourney(journeyId);
    setConfirmOpen(false);
    if (!res.ok) {
      setLegError(`${res.error.message} Unable to delete remotely. Please retry.`);
      return;
    }
    router.push("/dashboard");
  }

  function handleRefresh() {
    refreshJourneys();
    setStatusMessage("Recalculated connection margins from saved journey data.");
  }

  async function handleRefreshLegLiveStatus(leg: JourneyLeg) {
    if (!journey) {
      return;
    }
    const targetDate = leg.journeyDate ?? journey.travelDate;
    setRefreshingLegId(leg.id);
    setLegError(null);
    setStatusMessage(null);

    const res = await defaultLokoProvider.getLiveTrainStatus(
      leg.trainNumber,
      targetDate
    );

    setRefreshingLegId(null);

    if (!res.ok) {
      setLegError(
        `Train ${leg.trainNumber}: ${res.error.message}`
      );
      return;
    }

    const nowIso = new Date().toISOString();
    const updatedLegs = journey.legs.map((item) =>
      item.id === leg.id ? applyLiveStatusToLeg(item, res.data) : item
    );
    const updatedJourney = {
      ...journey,
      legs: updatedLegs,
      lastRefreshedAt: res.data.lastUpdatedIso ?? nowIso,
      updatedAt: nowIso,
    };

    const saveRes = await saveJourney(updatedJourney, true);
    if (!saveRes.ok) {
      setLegError(
        `${saveRes.error.message} Live status was fetched, but remote save failed.`
      );
      return;
    }
    localNotificationStorage.evaluateAndRecord([saveRes.data]);
    setStatusMessage(
      `Updated live status for Train ${leg.trainNumber} (delay: +${res.data.delayMinutes}m). Connection risk recalculated.`
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <ButtonLink href="/dashboard" variant="ghost" size="sm">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Dashboard
        </ButtonLink>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" onClick={handleRefresh}>
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Recalculate
          </Button>
          <ButtonLink
            href={`/track/live?journey=${encodeURIComponent(journey.id)}`}
            variant="secondary"
            size="sm"
          >
            Live Timeline
          </ButtonLink>
          <ButtonLink
            href={`/simulator?journey=${encodeURIComponent(journey.id)}`}
            variant="secondary"
            size="sm"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            Simulate Delay
          </ButtonLink>
          <ButtonLink
            href={`/journeys/new?edit=${encodeURIComponent(journey.id)}`}
            size="sm"
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            Edit Journey
          </ButtonLink>
          <Button
            variant="ghost"
            size="sm"
            className="text-red-700 hover:bg-risk-critical/12 hover:text-red-800"
            onClick={() => setConfirmOpen(true)}
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Delete
          </Button>
        </div>
      </div>

      {statusMessage ? (
        <p className="text-xs text-blue-700" aria-live="polite">
          {statusMessage}
        </p>
      ) : null}

      {legError ? (
        <Card className="border-risk-critical/50 bg-risk-critical/10 p-3.5 text-xs text-red-800">
          {legError}
        </Card>
      ) : null}

      {networkModel ? (
        <div className="flex flex-col gap-6">
          <RailwayNetworkVisualization network={networkModel} />
          <JourneyConnectionTimeline network={networkModel} />
        </div>
      ) : null}

      <Card className="border-border-strong bg-surface/95">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border-subtle pb-5">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
                {journey.name}
              </h1>
              {hasDemoData ? <Badge variant="demo">Demo Data</Badge> : null}
              {journey.pnrMasked ? (
                <Badge variant="neutral">PNR {journey.pnrMasked}</Badge>
              ) : null}
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-ink-muted">
              <span className="font-medium text-ink">
                {journey.startStation}
              </span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
              <span className="font-medium text-ink">
                {journey.destinationStation}
              </span>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-ink-muted">
              <span className="inline-flex items-center gap-1.5 font-mono">
                <Calendar className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                {journey.travelDate}
              </span>
              <span className="inline-flex items-center gap-1.5 font-mono">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                Updated {formatLastUpdated(journey.updatedAt)}
              </span>
              {journey.lastRefreshedAt ? (
                <DataFreshnessBadge lastUpdatedIso={journey.lastRefreshedAt} />
              ) : null}
            </div>
          </div>

          {enriched.evaluation?.overallRiskLevel ? (
            <RiskIndicator level={enriched.evaluation.overallRiskLevel} />
          ) : (
            <Badge variant="neutral">Direct</Badge>
          )}
        </div>

        <div className="mt-6 flex flex-col gap-3">
          <h2 className="font-mono text-xs font-semibold tracking-widest text-primary uppercase">
            Train Sequence ({journey.legs.length}{" "}
            {journey.legs.length === 1 ? "leg" : "legs"})
          </h2>
          <div className="grid gap-3 md:grid-cols-2">
            {journey.legs.map((leg, index) => {
              const isRefreshing = refreshingLegId === leg.id;

              return (
                <div
                  key={leg.id}
                  className="flex flex-col justify-between rounded-xl border border-border-subtle bg-canvas/70 p-4"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="inline-flex items-center gap-1.5 font-mono font-semibold text-primary">
                        <TrainFront className="h-3.5 w-3.5" aria-hidden="true" />
                        Leg {index + 1} · {leg.trainNumber}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <Badge
                          variant={leg.source === "DEMO" ? "demo" : "neutral"}
                        >
                          {SOURCE_LABELS[leg.source]}
                        </Badge>
                        {leg.source !== "DEMO" ? (
                          <button
                            type="button"
                            disabled={isRefreshing}
                            onClick={() => {
                              void handleRefreshLegLiveStatus(leg);
                            }}
                            className="inline-flex items-center gap-1 rounded-md border border-border-subtle bg-surface px-2 py-1 text-[11px] font-medium text-ink transition-colors hover:border-primary/60 disabled:opacity-50"
                          >
                            {isRefreshing ? (
                              <Loader2
                                className="h-3 w-3 animate-spin"
                                aria-hidden="true"
                              />
                            ) : (
                              <RefreshCw className="h-3 w-3" aria-hidden="true" />
                            )}
                            Refresh Status
                          </button>
                        ) : null}
                      </div>
                    </div>

                    <p className="mt-1 text-sm font-medium text-ink">
                      {leg.trainName}
                    </p>

                    <div className="mt-3 flex items-center justify-between gap-2 text-xs">
                      <div>
                        <p className="font-medium text-ink">
                          {leg.departureStation}
                        </p>
                        <p className="font-mono tabular-nums text-ink-muted">
                          Dep {leg.departureTime}
                          {leg.departureDayOffset > 0
                            ? ` (+${leg.departureDayOffset}d)`
                            : ""}
                        </p>
                      </div>
                      <ArrowRight className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                      <div className="text-right">
                        <p className="font-medium text-ink">
                          {leg.arrivalStation}
                        </p>
                        <p className="font-mono tabular-nums text-ink-muted">
                          Arr {leg.estimatedArrivalTime ?? leg.arrivalTime}
                          {leg.arrivalDayOffset > 0
                            ? ` (+${leg.arrivalDayOffset}d)`
                            : ""}
                        </p>
                        {leg.estimatedArrivalTime &&
                        leg.estimatedArrivalTime !== leg.arrivalTime ? (
                          <p className="font-mono text-[10px] text-ink-muted line-through">
                            Sched {leg.arrivalTime}
                          </p>
                        ) : null}
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle pt-2.5 text-xs text-ink-muted">
                    <span className="font-mono">
                      Delay: {leg.estimatedDelayMinutes}m
                    </span>
                    {index < journey.legs.length - 1 ? (
                      <span className="font-mono">
                        Transfer buffer: {leg.transferBufferMinutes}m
                      </span>
                    ) : (
                      <span>Final destination</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </Card>

      {enriched.evaluation && enriched.evaluation.connections.length > 0 ? (
        <div className="flex flex-col gap-3">
          <h2 className="text-lg font-semibold text-ink">
            Connection Risk Analysis
          </h2>
          <div className="grid gap-4 lg:grid-cols-2">
            {enriched.evaluation.connections.map((connection) => (
              <ConnectionRiskCard
                key={`${connection.fromLegId}-${connection.toLegId}`}
                title={`Connection ${connection.connectionIndex + 1}`}
                connectingStation={connection.connectingStation}
                risk={connection.risk}
              />
            ))}
          </div>
        </div>
      ) : enriched.evaluationError ? (
        <Card className="border-risk-critical/50 bg-risk-critical/10">
          <p className="text-sm text-red-800">{enriched.evaluationError}</p>
        </Card>
      ) : null}

      {journey.legs.length >= 2 ? (
        <AlternativeConnectionsSection
          incomingLeg={
            journey.legs.find(
              (leg) =>
                leg.id === enriched.evaluation?.tightestConnection?.fromLegId
            ) ?? journey.legs[0]
          }
          nextLeg={
            journey.legs.find(
              (leg) =>
                leg.id === enriched.evaluation?.tightestConnection?.toLegId
            ) ?? journey.legs[1]
          }
          travelDate={journey.travelDate}
          destinationStation={journey.destinationStation}
          currentMarginMinutes={
            enriched.evaluation?.tightestConnection?.risk
              .remainingMarginMinutes ?? null
          }
        />
      ) : null}

      <Modal
        open={confirmOpen}
        title="Delete this journey?"
        description={`This removes "${journey.name}" from your local storage.`}
        onClose={() => setConfirmOpen(false)}
        footer={
          <>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setConfirmOpen(false)}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              className="bg-risk-critical hover:bg-red-600"
              onClick={handleConfirmDelete}
            >
              Delete Journey
            </Button>
          </>
        }
      />
    </div>
  );
}
