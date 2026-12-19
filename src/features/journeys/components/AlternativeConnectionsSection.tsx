"use client";

import { useEffect, useState } from "react";
import { AlertCircle, ArrowRight, Compass, Loader2, Search } from "lucide-react";
import { Badge } from "@/components/shared/Badge";
import { Button } from "@/components/shared/Button";
import { Card } from "@/components/shared/Card";
import { EmptyState } from "@/components/shared/EmptyState";
import { RiskIndicator } from "@/components/shared/RiskIndicator";
import { calculateConnectionRisk } from "@/features/risk-engine/services/connectionRiskEngine";
import type { ConnectionRisk } from "@/features/risk-engine/types/riskEngine";
import { createTrainDataProvider } from "@/infrastructure/adapters/trainDataProviderFactory";
import { defaultLokoProvider } from "@/infrastructure/adapters/lokoRailwayProvider";
import type { JourneyLeg } from "@/types/journey";
import type { RouteTrainOption } from "@/types/railway";
import type { AlternativeConnectionOption } from "@/types/train";

interface AlternativeConnectionsSectionProps {
  incomingLeg: JourneyLeg;
  nextLeg?: JourneyLeg;
  travelDate: string;
  destinationStation: string;
  currentMarginMinutes: number | null;
}

interface EvaluatedLiveAlternative {
  option: RouteTrainOption;
  risk: ConnectionRisk;
  deltaMinutes: number | null;
}

const demoProvider = createTrainDataProvider("demo");

async function resolveStationCode(
  stationName: string,
  explicitCode?: string
): Promise<string | null> {
  if (explicitCode && explicitCode.trim().length > 0) {
    return explicitCode.trim().toUpperCase();
  }
  const cleaned = stationName.replace(/\([^)]*\)/g, "").trim();
  if (cleaned.length < 2) {
    return null;
  }
  const res = await defaultLokoProvider.searchStations(cleaned);
  if (!res.ok || res.data.length === 0) {
    return null;
  }
  return res.data[0].code;
}

export function AlternativeConnectionsSection({
  incomingLeg,
  nextLeg,
  travelDate,
  destinationStation,
  currentMarginMinutes,
}: AlternativeConnectionsSectionProps) {
  const [liveAlternatives, setLiveAlternatives] = useState<
    EvaluatedLiveAlternative[] | null
  >(null);
  const [liveLoading, setLiveLoading] = useState(false);
  const [liveError, setLiveError] = useState<string | null>(null);
  const [searchedRouteLabel, setSearchedRouteLabel] = useState<string | null>(
    null
  );

  const [demoOptions, setDemoOptions] = useState<AlternativeConnectionOption[]>(
    []
  );

  useEffect(() => {
    let active = true;
    demoProvider
      .getAlternativeConnections(incomingLeg.arrivalStation, destinationStation)
      .then((results) => {
        if (active) {
          setDemoOptions(results);
        }
      })
      .catch(() => {
        if (active) {
          setDemoOptions([]);
        }
      });

    return () => {
      active = false;
    };
  }, [destinationStation, incomingLeg.arrivalStation]);

  async function handleSearchLiveAlternatives() {
    setLiveLoading(true);
    setLiveError(null);

    const targetDestination = nextLeg?.arrivalStation ?? destinationStation;
    const [fromCode, toCode] = await Promise.all([
      resolveStationCode(
        incomingLeg.arrivalStation,
        incomingLeg.arrivalStationCode
      ),
      resolveStationCode(targetDestination, nextLeg?.arrivalStationCode),
    ]);

    if (!fromCode || !toCode) {
      setLiveLoading(false);
      setLiveError(
        `Could not resolve station codes for "${incomingLeg.arrivalStation}" or "${targetDestination}".`
      );
      return;
    }

    const routeRes = await defaultLokoProvider.searchRouteTrains(
      fromCode,
      toCode,
      nextLeg?.journeyDate ?? travelDate
    );

    setLiveLoading(false);

    if (!routeRes.ok) {
      setLiveError(routeRes.error.message);
      return;
    }

    const evaluated: EvaluatedLiveAlternative[] = [];
    for (const option of routeRes.data) {
      if (
        nextLeg &&
        option.trainNumber.trim() === nextLeg.trainNumber.trim()
      ) {
        continue;
      }
      if (!option.runsOnDate) {
        continue;
      }

      const calc = calculateConnectionRisk({
        previousArrivalTime: incomingLeg.arrivalTime,
        nextDepartureTime: option.departureTime,
        estimatedDelayMinutes: incomingLeg.estimatedDelayMinutes,
        transferBufferMinutes: incomingLeg.transferBufferMinutes,
        inferOvernightGap: true,
        source: "THIRD_PARTY_LIVE",
        connectingStation: option.fromStationName || incomingLeg.arrivalStation,
      });

      if (!calc.ok) {
        continue;
      }

      evaluated.push({
        option,
        risk: calc.data,
        deltaMinutes:
          currentMarginMinutes !== null
            ? calc.data.remainingMarginMinutes - currentMarginMinutes
            : null,
      });
    }

    evaluated.sort((left, right) => {
      const leftViable = left.risk.remainingMarginMinutes >= 0 ? 0 : 1;
      const rightViable = right.risk.remainingMarginMinutes >= 0 ? 0 : 1;
      if (leftViable !== rightViable) {
        return leftViable - rightViable;
      }
      return (
        left.risk.remainingMarginMinutes - right.risk.remainingMarginMinutes
      );
    });

    setSearchedRouteLabel(`${fromCode} → ${toCode}`);
    setLiveAlternatives(evaluated.slice(0, 8));
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-ink">
            Alternative Connections
          </h2>
          <p className="text-xs text-ink-muted">
            Search live trains between {incomingLeg.arrivalStation} and{" "}
            {nextLeg?.arrivalStation ?? destinationStation} via Loko (
            <code>/api/v1/search/route</code>) and compare connection margins.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="demo">
            {liveAlternatives !== null ? "Third-Party Live" : "On-Demand Search"}
          </Badge>
          <Button
            variant="secondary"
            size="sm"
            disabled={liveLoading}
            onClick={() => {
              void handleSearchLiveAlternatives();
            }}
          >
            {liveLoading ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                Searching...
              </>
            ) : (
              <>
                <Search className="h-3.5 w-3.5" aria-hidden="true" />
                Find Live Alternatives
              </>
            )}
          </Button>
        </div>
      </div>

      {liveError ? (
        <Card className="border-risk-critical/50 bg-risk-critical/10 p-4">
          <div className="flex items-start gap-2.5 text-xs text-red-800" role="alert">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{liveError}</span>
          </div>
        </Card>
      ) : null}

      {liveAlternatives !== null ? (
        liveAlternatives.length === 0 ? (
          <EmptyState
            icon={<Compass className="h-5 w-5" aria-hidden="true" />}
            title={`No alternative trains found on ${searchedRouteLabel ?? "this route"}`}
            description="No other trains running on this date matched the route from the connecting station."
          />
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {liveAlternatives.map(({ option, risk, deltaMinutes }) => (
              <Card
                key={`${option.trainNumber}-${option.fromStationCode}-${option.departureTime}`}
                className="p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-mono text-xs font-semibold text-primary">
                      {option.trainNumber} · {option.trainName}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs font-medium text-ink">
                      <span>
                        {option.fromStationName} ({option.fromStationCode})
                      </span>
                      <ArrowRight
                        className="h-3.5 w-3.5 text-ink-muted"
                        aria-hidden="true"
                      />
                      <span>
                        {option.toStationName} ({option.toStationCode})
                      </span>
                    </div>
                  </div>
                  <RiskIndicator level={risk.riskLevel} />
                </div>

                <div className="mt-3 grid grid-cols-3 gap-2 rounded-lg border border-border-subtle bg-canvas/65 p-2.5 text-center text-xs">
                  <div>
                    <p className="font-mono font-semibold text-ink">
                      {option.departureTime}
                    </p>
                    <p className="text-[11px] text-ink-muted">
                      Dep{option.platform ? ` · PF ${option.platform}` : ""}
                    </p>
                  </div>
                  <div>
                    <p className="font-mono font-semibold text-ink">
                      {option.arrivalTime}
                      {option.daySpan > 0 ? ` (+${option.daySpan}d)` : ""}
                    </p>
                    <p className="text-[11px] text-ink-muted">
                      {option.durationLabel || "Arrival"}
                    </p>
                  </div>
                  <div>
                    <p className="font-mono font-semibold tabular-nums text-ink">
                      {risk.remainingMarginMinutes > 0
                        ? `+${risk.remainingMarginMinutes}m`
                        : `${risk.remainingMarginMinutes}m`}
                    </p>
                    <p className="text-[11px] text-ink-muted">
                      {deltaMinutes !== null
                        ? `${deltaMinutes >= 0 ? "+" : ""}${deltaMinutes}m vs current`
                        : "Margin"}
                    </p>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )
      ) : demoOptions.length > 0 ? (
        <div className="grid gap-4 lg:grid-cols-2">
          {demoOptions.map((option) => {
            const evaluation = calculateConnectionRisk({
              previousArrivalTime: incomingLeg.arrivalTime,
              nextDepartureTime: option.departureTime,
              previousArrivalDayOffset: incomingLeg.arrivalDayOffset,
              nextDepartureDayOffset:
                incomingLeg.arrivalDayOffset + option.departureDayOffset,
              estimatedDelayMinutes: incomingLeg.estimatedDelayMinutes,
              transferBufferMinutes: incomingLeg.transferBufferMinutes,
              source: option.source,
              connectingStation: option.connectingStation,
            });

            const deltaMinutes =
              evaluation.ok && currentMarginMinutes !== null
                ? evaluation.data.remainingMarginMinutes - currentMarginMinutes
                : null;

            return (
              <Card key={option.id} className="p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-mono text-xs font-semibold text-primary">
                        {option.trainName} {option.trainNumber}
                      </p>
                      <Badge variant="demo">Demo Sample</Badge>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5 text-sm font-medium text-ink">
                      <span>{option.connectingStation}</span>
                      <ArrowRight
                        className="h-3.5 w-3.5 text-ink-muted"
                        aria-hidden="true"
                      />
                      <span>{option.destinationStation}</span>
                    </div>
                  </div>
                  {evaluation.ok ? (
                    <RiskIndicator level={evaluation.data.riskLevel} />
                  ) : null}
                </div>

                <div className="mt-3 grid grid-cols-3 gap-2 rounded-lg border border-border-subtle bg-canvas/65 p-2.5 text-center text-xs">
                  <div>
                    <p className="font-mono font-semibold text-ink">
                      {option.departureTime}
                    </p>
                    <p className="text-[11px] text-ink-muted">Departure</p>
                  </div>
                  <div>
                    <p className="font-mono font-semibold text-ink">
                      {option.arrivalTime}
                      {option.arrivalDayOffset > 0 ? " (+1d)" : ""}
                    </p>
                    <p className="text-[11px] text-ink-muted">Arrival</p>
                  </div>
                  <div>
                    <p className="font-mono font-semibold tabular-nums text-emerald-700">
                      {evaluation.ok
                        ? `${evaluation.data.remainingMarginMinutes}m`
                        : "N/A"}
                    </p>
                    <p className="text-[11px] text-ink-muted">
                      {deltaMinutes !== null && deltaMinutes >= 0
                        ? `+${deltaMinutes}m vs current`
                        : "Margin"}
                    </p>
                  </div>
                </div>

                <p className="mt-2.5 text-xs text-ink-muted">{option.note}</p>
              </Card>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon={<Compass className="h-5 w-5" aria-hidden="true" />}
          title="Search live alternative trains"
          description="Click Find Live Alternatives above to check real trains running from your connecting station to your destination."
        />
      )}
    </div>
  );
}
