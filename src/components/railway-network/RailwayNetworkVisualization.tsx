"use client";

import { useEffect, useMemo, useState } from "react";
import { Pause, Play, RotateCcw } from "lucide-react";
import { Badge } from "@/components/shared/Badge";
import { Button } from "@/components/shared/Button";
import { Card } from "@/components/shared/Card";
import { TrainInformationCard } from "@/components/railway-network/TrainInformationCard";
import { cn } from "@/lib/utils/cn";
import type {
  RailwayNetworkModel,
  RailwayRoute,
  RailwayStation,
  TrainLivePosition,
} from "@/types/railwayNetwork";

interface RailwayNetworkVisualizationProps {
  network: RailwayNetworkModel;
  externalPlaying?: boolean;
  externalSpeed?: 1 | 2 | 5;
  showPlaybackControls?: boolean;
  onSelectRoute?: (routeId: string | null) => void;
}

function interpolateRoutePoint(
  stations: readonly RailwayStation[],
  ratio: number
): { x: number; y: number } {
  if (stations.length === 0) {
    return { x: 0, y: 0 };
  }
  if (stations.length === 1) {
    return { x: stations[0].x, y: stations[0].y };
  }

  const clamped = Math.min(1, Math.max(0, ratio));
  const scaled = clamped * (stations.length - 1);
  const segIndex = Math.min(stations.length - 2, Math.floor(scaled));
  const localT = scaled - segIndex;
  const from = stations[segIndex];
  const to = stations[segIndex + 1];

  return {
    x: from.x + (to.x - from.x) * localT,
    y: from.y + (to.y - from.y) * localT,
  };
}

function buildPolylinePoints(stations: readonly RailwayStation[]): string {
  return stations.map((station) => `${station.x},${station.y}`).join(" ");
}

export function RailwayNetworkVisualization({
  network,
  externalPlaying,
  externalSpeed,
  showPlaybackControls = true,
  onSelectRoute,
}: RailwayNetworkVisualizationProps) {
  const [selectedRouteId, setSelectedRouteId] = useState<string | null>(null);
  const [selectedTrainNumber, setSelectedTrainNumber] = useState<string | null>(
    null
  );
  const [internalPlaying, setInternalPlaying] = useState(true);
  const [internalSpeed, setInternalSpeed] = useState<1 | 2 | 5>(1);
  const [tickProgress, setTickProgress] = useState(0);

  const isPlaying = externalPlaying ?? internalPlaying;
  const speed = externalSpeed ?? internalSpeed;

  useEffect(() => {
    if (!isPlaying) {
      return;
    }

    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion) {
      return;
    }

    const intervalMs = 80;
    const step = 0.008 * speed;
    const timer = window.setInterval(() => {
      setTickProgress((prev) => (prev + step >= 1 ? 0 : prev + step));
    }, intervalMs);

    return () => {
      window.clearInterval(timer);
    };
  }, [isPlaying, speed]);

  const routeMap = useMemo(
    () => new Map<string, RailwayRoute>(network.routes.map((r) => [r.routeId, r])),
    [network.routes]
  );

  const selectedTrain: TrainLivePosition | null = useMemo(
    () =>
      selectedTrainNumber
        ? (network.trains.find(
            (train) => train.trainNumber === selectedTrainNumber
          ) ?? null)
        : null,
    [network.trains, selectedTrainNumber]
  );

  function handleRouteToggle(routeId: string | null) {
    const next = selectedRouteId === routeId ? null : routeId;
    setSelectedRouteId(next);
    if (onSelectRoute) {
      onSelectRoute(next);
    }
  }

  function handleResetPlayback() {
    setTickProgress(0);
    setInternalPlaying(false);
  }

  const hasCriticalConnection = network.connections.some(
    (conn) => conn.risk?.riskLevel === "CRITICAL" || conn.cancelled
  );

  return (
    <Card className="overflow-hidden border-slate-300 bg-[#0d1b2e] p-4 text-white sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/15 pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[11px] font-semibold tracking-widest text-sky-300 uppercase">
              Railway Network Control
            </span>
            <Badge
              variant={network.dataSource === "DEMO" ? "demo" : "primary"}
            >
              {network.dataSource === "DEMO"
                ? "Demonstration Network"
                : network.dataSource === "THIRD_PARTY_LIVE"
                  ? "Third-Party Live"
                  : "Manual Schedule"}
            </Badge>
          </div>
          <h2 className="mt-1 text-base font-bold text-white sm:text-lg">
            {network.title}
          </h2>
          <p className="text-xs text-slate-300">{network.subtitle}</p>
        </div>

        {showPlaybackControls ? (
          <div className="flex flex-wrap items-center gap-1.5">
            <Button
              variant="secondary"
              size="sm"
              className="h-8 border-white/20 bg-white/10 text-white hover:bg-white/20"
              onClick={() => setInternalPlaying((prev) => !prev)}
            >
              {isPlaying ? (
                <>
                  <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                  Pause
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  Play
                </>
              )}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="h-8 text-slate-200 hover:bg-white/10 hover:text-white"
              onClick={handleResetPlayback}
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset
            </Button>
            {([1, 2, 5] as const).map((spd) => (
              <button
                key={spd}
                type="button"
                onClick={() => setInternalSpeed(spd)}
                className={cn(
                  "h-8 rounded-md border px-2.5 font-mono text-xs font-semibold transition-colors",
                  speed === spd
                    ? "border-sky-400 bg-sky-500/25 text-white"
                    : "border-white/15 bg-white/5 text-slate-300 hover:bg-white/15"
                )}
              >
                {spd}x
              </button>
            ))}
          </div>
        ) : null}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => handleRouteToggle(null)}
          className={cn(
            "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
            selectedRouteId === null
              ? "border-white/40 bg-white/15 text-white"
              : "border-white/15 bg-white/5 text-slate-300 hover:bg-white/10"
          )}
        >
          All Routes ({network.routes.length})
        </button>
        {network.routes.map((route) => {
          const isSelected = selectedRouteId === route.routeId;
          return (
            <button
              key={route.routeId}
              type="button"
              onClick={() => handleRouteToggle(route.routeId)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                isSelected
                  ? "border-white bg-white/20 text-white"
                  : "border-white/15 bg-white/5 text-slate-200 hover:bg-white/15"
              )}
            >
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: route.color }}
              />
              <span>{route.routeName}</span>
              <span className="font-mono text-[10px] text-slate-300">
                {route.durationLabel}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-4 overflow-x-auto rounded-xl border border-white/10 bg-[#081322] p-2 sm:p-3">
        <svg
          viewBox="0 0 900 355"
          className="h-auto min-w-[680px] w-full select-none"
          role="img"
          aria-label="Interactive railway network map"
        >
          {network.routes.map((route) => {
            const isDimmed =
              selectedRouteId !== null && selectedRouteId !== route.routeId;
            return (
              <g
                key={route.routeId}
                style={{ opacity: isDimmed ? 0.22 : 1 }}
                className="transition-opacity duration-200"
              >
                <polyline
                  points={buildPolylinePoints(route.stations)}
                  fill="none"
                  stroke={route.color}
                  strokeWidth={route.isPrimaryJourneyRoute ? 5 : 3.5}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeDasharray={
                    hasCriticalConnection && route.isPrimaryJourneyRoute
                      ? "10 6"
                      : undefined
                  }
                />

                {route.stations.map((station) => (
                  <g key={`${route.routeId}-${station.stationCode}-${station.sequence}`}>
                    {station.isInterchange ? (
                      <>
                        <circle
                          cx={station.x}
                          cy={station.y}
                          r={10}
                          fill="#081322"
                          stroke="#f59e0b"
                          strokeWidth={2.5}
                        />
                        <circle
                          cx={station.x}
                          cy={station.y}
                          r={4.5}
                          fill="#f8fafc"
                        />
                      </>
                    ) : (
                      <circle
                        cx={station.x}
                        cy={station.y}
                        r={5.5}
                        fill="#f8fafc"
                        stroke={route.color}
                        strokeWidth={2.5}
                      />
                    )}
                    <text
                      x={station.x}
                      y={station.y - 14}
                      textAnchor="middle"
                      fill="#e2e8f0"
                      fontSize="11"
                      fontWeight={station.isInterchange ? "700" : "500"}
                    >
                      {station.stationName}
                    </text>
                    <text
                      x={station.x}
                      y={station.y + 22}
                      textAnchor="middle"
                      fill="#94a3b8"
                      fontSize="10"
                      fontFamily="monospace"
                    >
                      {station.stationCode}
                    </text>
                  </g>
                ))}
              </g>
            );
          })}

          {network.trains.map((train) => {
            const route = routeMap.get(train.routeId);
            if (!route) {
              return null;
            }
            const isDimmed =
              selectedRouteId !== null && selectedRouteId !== route.routeId;

            const baseRatio =
              train.progressRatio !== null
                ? train.status === "HALTED"
                  ? train.progressRatio
                  : (train.progressRatio + tickProgress) % 1
                : 0.5;
            const point = interpolateRoutePoint(route.stations, baseRatio);
            const isSelected = selectedTrainNumber === train.trainNumber;
            const markerColor =
              train.delayMinutes > 15
                ? "#ef4444"
                : train.delayMinutes > 0
                  ? "#f59e0b"
                  : "#22c55e";

            return (
              <g
                key={train.trainNumber}
                transform={`translate(${point.x}, ${point.y})`}
                style={{ opacity: isDimmed ? 0.25 : 1, cursor: "pointer" }}
                onClick={() =>
                  setSelectedTrainNumber((prev) =>
                    prev === train.trainNumber ? null : train.trainNumber
                  )
                }
              >
                <circle
                  r={isSelected ? 17 : 13}
                  fill={markerColor}
                  fillOpacity={0.22}
                />
                <circle
                  r={9}
                  fill={markerColor}
                  stroke="#ffffff"
                  strokeWidth={2}
                />
                <rect
                  x={-24}
                  y={-30}
                  width={48}
                  height={16}
                  rx={4}
                  fill="#0f172a"
                  stroke={markerColor}
                  strokeWidth={1}
                />
                <text
                  x={0}
                  y={-19}
                  textAnchor="middle"
                  fill="#ffffff"
                  fontSize="9.5"
                  fontWeight="700"
                  fontFamily="monospace"
                >
                  {train.trainNumber}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-[11px] text-slate-300">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
            On time
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
            Minor delay
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-red-500" />
            Heavy delay
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full border-2 border-amber-400 bg-white" />
            Interchange junction
          </span>
        </div>
        <span>
          Click any train marker to inspect status · Playback controls animate
          visualization only
        </span>
      </div>

      {selectedTrain ? (
        <div className="mt-4">
          <TrainInformationCard
            train={selectedTrain}
            onClose={() => setSelectedTrainNumber(null)}
          />
        </div>
      ) : null}
    </Card>
  );
}
