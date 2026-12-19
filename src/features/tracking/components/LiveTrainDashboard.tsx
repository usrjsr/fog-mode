"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AlertCircle, Radio } from "lucide-react";
import { ConnectionRiskCard } from "@/components/journey/ConnectionRiskCard";
import { Badge } from "@/components/shared/Badge";
import { ButtonLink } from "@/components/shared/Button";
import { Card } from "@/components/shared/Card";
import { EmptyState } from "@/components/shared/EmptyState";
import { useLocalJourneys } from "@/features/journeys/hooks/useLocalJourneys";
import { enrichJourneyWithRisk } from "@/features/journeys/services/journeySummary";
import { TrainRouteTimeline } from "@/features/tracking/components/TrainRouteTimeline";
import { TrainStatusHeader } from "@/features/tracking/components/TrainStatusHeader";
import {
  applyLiveStatusToLeg,
  enrichLiveStatusWithStationNames,
} from "@/features/tracking/services/liveTrackingService";
import { defaultLokoProvider } from "@/infrastructure/adapters/lokoRailwayProvider";
import { localNotificationStorage } from "@/lib/storage/localNotificationStorage";
import type { NormalizedLiveStatus } from "@/types/railway";

export function LiveTrainDashboard() {
  const searchParams = useSearchParams();
  const journeyId = searchParams.get("journey");
  const queryTrain = searchParams.get("train");
  const queryDate = searchParams.get("date");

  const { journeys, saveJourney } = useLocalJourneys();
  const journey = useMemo(
    () =>
      journeyId ? (journeys.find((item) => item.id === journeyId) ?? null) : null,
    [journeyId, journeys]
  );

  const primaryLeg = journey?.legs[0] ?? null;
  const activeTrainNumber = primaryLeg?.trainNumber ?? queryTrain ?? "";
  const activeDate = journey?.travelDate ?? queryDate ?? "";

  const [status, setStatus] = useState<NormalizedLiveStatus | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchLiveStatus = useCallback(async () => {
    if (!activeTrainNumber || !activeDate) {
      return;
    }

    setLoading(true);
    setError(null);

    const res = await defaultLokoProvider.getLiveTrainStatus(
      activeTrainNumber,
      activeDate
    );

    if (!res.ok) {
      setLoading(false);
      setError(res.error.message);
      return;
    }

    let nextStatus = res.data;
    const codesToResolve = [
      ...(nextStatus.currentStationCode ? [nextStatus.currentStationCode] : []),
      ...nextStatus.stops.map((stop) => stop.stationCode),
    ];

    if (codesToResolve.length > 0) {
      const namesRes = await defaultLokoProvider.resolveStationNames(codesToResolve);
      if (namesRes.ok) {
        nextStatus = enrichLiveStatusWithStationNames(nextStatus, namesRes.data);
      }
    }

    setStatus(nextStatus);
    setLoading(false);

    if (journey) {
      const updatedLegs = journey.legs.map((leg, index) =>
        index === 0 ? applyLiveStatusToLeg(leg, nextStatus) : leg
      );
      const updatedJourney = {
        ...journey,
        legs: updatedLegs,
        lastRefreshedAt: nextStatus.lastUpdatedIso ?? new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      const saveRes = await saveJourney(updatedJourney, true);
      if (saveRes.ok) {
        localNotificationStorage.evaluateAndRecord([saveRes.data]);
      } else {
        setError(
          `${saveRes.error.message} Live status loaded, but remote save failed.`
        );
      }
    }
  }, [activeDate, activeTrainNumber, journey, saveJourney]);

  useEffect(() => {
    if (!activeTrainNumber || !activeDate) {
      return;
    }
    const timer = window.setTimeout(() => {
      void fetchLiveStatus();
    }, 0);
    return () => {
      window.clearTimeout(timer);
    };
  }, [activeDate, activeTrainNumber, fetchLiveStatus]);

  const enriched = useMemo(
    () => (journey ? enrichJourneyWithRisk(journey) : null),
    [journey]
  );

  if (!activeTrainNumber || !activeDate) {
    return (
      <EmptyState
        icon={<Radio className="h-5 w-5" aria-hidden="true" />}
        title="No train selected for live tracking"
        description="Import a journey with a PNR or search by train name/number without a PNR to open live status tracking."
        action={
          <ButtonLink href="/track" size="sm">
            Track Your Journey
          </ButtonLink>
        }
      />
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {journey ? (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="font-semibold text-ink">{journey.name}</span>
            <Badge variant="neutral">
              {journey.journeySource === "PNR"
                ? `PNR ${journey.pnrMasked ?? ""}`
                : journey.journeySource === "GENERAL_TICKET"
                  ? "General Ticket"
                  : journey.journeySource ?? "Saved"}
            </Badge>
          </div>
          <div className="flex flex-wrap gap-2">
            <ButtonLink
              href={`/journeys/${journey.id}`}
              variant="secondary"
              size="sm"
            >
              Journey Details
            </ButtonLink>
            <ButtonLink
              href={`/simulator?journey=${encodeURIComponent(journey.id)}`}
              variant="ghost"
              size="sm"
            >
              Simulate Delay
            </ButtonLink>
          </div>
        </div>
      ) : null}

      {error ? (
        <Card className="border-risk-critical/50 bg-risk-critical/10 p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2.5 text-sm text-red-800" role="alert">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
            <div className="flex flex-wrap gap-2">
              <ButtonLink href="/journeys/new" variant="secondary" size="sm">
                Manual Entry
              </ButtonLink>
              <ButtonLink href="/simulator" variant="ghost" size="sm">
                Delay Simulator
              </ButtonLink>
            </div>
          </div>
        </Card>
      ) : null}

      {status ? (
        <>
          <TrainStatusHeader
            status={status}
            loading={loading}
            onRefresh={() => {
              void fetchLiveStatus();
            }}
          />

          {enriched?.evaluation && enriched.evaluation.connections.length > 0 ? (
            <div className="grid gap-4 lg:grid-cols-2">
              {enriched.evaluation.connections.map((connection) => (
                <ConnectionRiskCard
                  key={`${connection.fromLegId}-${connection.toLegId}`}
                  title="Updated Connection Risk"
                  connectingStation={connection.connectingStation}
                  risk={connection.risk}
                />
              ))}
            </div>
          ) : null}

          <TrainRouteTimeline
            stops={status.stops}
            currentStationCode={status.currentStationCode}
            nextStopStationCode={status.nextStopStationCode}
          />
        </>
      ) : loading ? (
        <Card className="p-8 text-center text-sm text-ink-muted">
          Fetching live status for train {activeTrainNumber} ({activeDate})...
        </Card>
      ) : null}
    </div>
  );
}
