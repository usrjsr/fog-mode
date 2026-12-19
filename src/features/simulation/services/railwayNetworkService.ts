import {
  formatMinutesDuration,
  parseTimeToMinutes,
} from "@/features/journeys/services/journeyBuilder";
import { RISK_LEVEL_PRIORITY } from "@/features/risk-engine/config/thresholds";
import { calculateConnectionRisk } from "@/features/risk-engine/services/connectionRiskEngine";
import type { Journey } from "@/types/journey";
import type {
  FogIntensity,
  RailwayConnectionLink,
  RailwayNetworkModel,
  RailwayRoute,
  RailwayStation,
  SimulationOutcome,
  SimulationParameters,
  SimulationScenarioPreset,
  TrainLivePosition,
} from "@/types/railwayNetwork";
import type { RiskLevel } from "@/types/risk";

export const ROUTE_COLORS = [
  "#1d4ed8",
  "#0f766e",
  "#7c3aed",
  "#ea580c",
] as const;

export const FOG_DELAY_PENALTY_MINUTES: Record<FogIntensity, number> = {
  CLEAR: 0,
  LIGHT: 8,
  MODERATE: 16,
  DENSE: 28,
  EXTREME: 45,
};

export const FOG_LABELS: Record<FogIntensity, string> = {
  CLEAR: "Clear",
  LIGHT: "Light Fog",
  MODERATE: "Moderate Fog",
  DENSE: "Dense Fog",
  EXTREME: "Extreme Fog",
};

export function addMinutesToClock(clock: string, deltaMinutes: number): string {
  const base = parseTimeToMinutes(clock);
  if (base === null) {
    return clock;
  }
  const total = ((base + Math.round(deltaMinutes)) % 1440 + 1440) % 1440;
  const hours = String(Math.floor(total / 60)).padStart(2, "0");
  const minutes = String(total % 60).padStart(2, "0");
  return `${hours}:${minutes}`;
}

export function createDemoMultiRouteNetwork(): RailwayNetworkModel {
  const routeAStations: RailwayStation[] = [
    { stationCode: "PNBE", stationName: "Patna", sequence: 1, x: 70, y: 150, status: "PASSED", scheduledDeparture: "04:10" },
    { stationCode: "ARA", stationName: "Ara", sequence: 2, x: 205, y: 95, status: "PASSED", scheduledArrival: "05:05", scheduledDeparture: "05:07" },
    { stationCode: "BXR", stationName: "Buxar", sequence: 3, x: 345, y: 95, status: "CURRENT", scheduledArrival: "06:10", scheduledDeparture: "06:12" },
    { stationCode: "PRYJ", stationName: "Prayagraj", sequence: 4, x: 495, y: 150, isInterchange: true, status: "INTERCHANGE", scheduledArrival: "10:30", scheduledDeparture: "11:00" },
    { stationCode: "CNB", stationName: "Kanpur", sequence: 5, x: 655, y: 150, isInterchange: true, status: "INTERCHANGE", scheduledArrival: "13:35", scheduledDeparture: "13:45" },
    { stationCode: "NDLS", stationName: "New Delhi", sequence: 6, x: 830, y: 150, status: "UPCOMING", scheduledArrival: "18:45" },
  ];

  const routeBStations: RailwayStation[] = [
    { stationCode: "PNBE", stationName: "Patna", sequence: 1, x: 70, y: 150, status: "PASSED", scheduledDeparture: "04:25" },
    { stationCode: "GAYA", stationName: "Gaya", sequence: 2, x: 205, y: 235, status: "PASSED", scheduledArrival: "06:15", scheduledDeparture: "06:20" },
    { stationCode: "DDU", stationName: "DDU Jn", sequence: 3, x: 345, y: 235, status: "UPCOMING", scheduledArrival: "08:50", scheduledDeparture: "09:00" },
    { stationCode: "PRYJ", stationName: "Prayagraj", sequence: 4, x: 495, y: 150, isInterchange: true, status: "INTERCHANGE", scheduledArrival: "10:40", scheduledDeparture: "11:25" },
    { stationCode: "CNB", stationName: "Kanpur", sequence: 5, x: 655, y: 150, isInterchange: true, status: "INTERCHANGE", scheduledArrival: "13:55", scheduledDeparture: "14:05" },
    { stationCode: "NDLS", stationName: "New Delhi", sequence: 6, x: 830, y: 150, status: "UPCOMING", scheduledArrival: "19:20" },
  ];

  const routeCStations: RailwayStation[] = [
    { stationCode: "PNBE", stationName: "Patna", sequence: 1, x: 70, y: 150, status: "PASSED", scheduledDeparture: "05:00" },
    { stationCode: "BSB", stationName: "Varanasi", sequence: 2, x: 290, y: 310, status: "CURRENT", scheduledArrival: "09:10", scheduledDeparture: "09:25" },
    { stationCode: "LKO", stationName: "Lucknow", sequence: 3, x: 560, y: 310, status: "UPCOMING", scheduledArrival: "14:05", scheduledDeparture: "14:15" },
    { stationCode: "NDLS", stationName: "New Delhi", sequence: 4, x: 830, y: 150, status: "UPCOMING", scheduledArrival: "21:10" },
  ];

  const routes: RailwayRoute[] = [
    {
      routeId: "route-a",
      routeName: "Route A · Patna → Prayagraj → Delhi",
      color: ROUTE_COLORS[0],
      durationLabel: "14h 35m",
      isPrimaryJourneyRoute: true,
      dataSource: "DEMO",
      stations: routeAStations,
      trainNumber: "12345",
      trainName: "Demo Express",
      delayMinutes: 0,
    },
    {
      routeId: "route-b",
      routeName: "Route B · Patna → Gaya → DDU → Delhi",
      color: ROUTE_COLORS[1],
      durationLabel: "14h 55m",
      isPrimaryJourneyRoute: false,
      isRecommendedAlternative: true,
      dataSource: "DEMO",
      stations: routeBStations,
      trainNumber: "54321",
      trainName: "Prayagraj Connector Demo",
      delayMinutes: 0,
    },
    {
      routeId: "route-c",
      routeName: "Route C · Patna → Varanasi → Lucknow → Delhi",
      color: ROUTE_COLORS[2],
      durationLabel: "16h 10m",
      isPrimaryJourneyRoute: false,
      dataSource: "DEMO",
      stations: routeCStations,
      trainNumber: "19801",
      trainName: "Awadh Link Demo",
      delayMinutes: 0,
    },
  ];

  const trains: TrainLivePosition[] = [
    {
      trainNumber: "12345",
      trainName: "Demo Express",
      routeId: "route-a",
      currentStation: "Buxar",
      currentStationCode: "BXR",
      nextStation: "Prayagraj",
      nextStationCode: "PRYJ",
      delayMinutes: 0,
      scheduledArrival: "10:30",
      estimatedArrival: "10:30",
      scheduledDeparture: "04:10",
      status: "ON_TIME",
      lastUpdatedAt: "Demo Baseline",
      dataSource: "DEMO",
      positionConfidence: "LOW",
      progressRatio: 0.45,
    },
    {
      trainNumber: "54321",
      trainName: "Prayagraj Connector Demo",
      routeId: "route-b",
      currentStation: "Gaya",
      currentStationCode: "GAYA",
      nextStation: "DDU Jn",
      nextStationCode: "DDU",
      delayMinutes: 0,
      scheduledArrival: "19:20",
      estimatedArrival: "19:20",
      scheduledDeparture: "11:00",
      status: "RUNNING",
      lastUpdatedAt: "Demo Baseline",
      dataSource: "DEMO",
      positionConfidence: "LOW",
      progressRatio: 0.25,
    },
    {
      trainNumber: "19801",
      trainName: "Awadh Link Demo",
      routeId: "route-c",
      currentStation: "Varanasi",
      currentStationCode: "BSB",
      nextStation: "Lucknow",
      nextStationCode: "LKO",
      delayMinutes: 0,
      scheduledArrival: "21:10",
      estimatedArrival: "21:10",
      scheduledDeparture: "05:00",
      status: "HALTED",
      lastUpdatedAt: "Demo Baseline",
      dataSource: "DEMO",
      positionConfidence: "LOW",
      progressRatio: 0.35,
    },
  ];

  const baseRisk = calculateConnectionRisk({
    previousArrivalTime: "10:30",
    nextDepartureTime: "11:00",
    estimatedDelayMinutes: 0,
    transferBufferMinutes: 10,
    source: "DEMO",
    connectingStation: "Prayagraj",
  });

  const connections: RailwayConnectionLink[] = [
    {
      id: "conn-12345-54321",
      fromRouteId: "route-a",
      toRouteId: "route-b",
      fromTrainNumber: "12345",
      toTrainNumber: "54321",
      connectingStation: "Prayagraj",
      connectingStationCode: "PRYJ",
      previousScheduledArrival: "10:30",
      previousEstimatedArrival: "10:30",
      nextScheduledDeparture: "11:00",
      transferBufferMinutes: 10,
      risk: baseRisk.ok ? baseRisk.data : null,
    },
  ];

  return {
    title: "Patna → Prayagraj → New Delhi Network (Demo)",
    subtitle:
      "Illustrative multi-route network demonstrating fog propagation and connection margins.",
    dataSource: "DEMO",
    routes,
    trains,
    connections,
    overallRiskLevel: baseRisk.ok ? baseRisk.data.riskLevel : null,
  };
}

export function buildNetworkFromJourney(journey: Journey): RailwayNetworkModel {
  const routes: RailwayRoute[] = [];
  const trains: TrainLivePosition[] = [];
  const connections: RailwayConnectionLink[] = [];

  const totalLegs = Math.max(1, journey.legs.length);
  const startX = 75;
  const endX = 825;
  const spanX = endX - startX;

  for (let index = 0; index < journey.legs.length; index += 1) {
    const leg = journey.legs[index];
    const legStartX = Math.round(startX + (spanX * index) / totalLegs);
    const legEndX = Math.round(startX + (spanX * (index + 1)) / totalLegs);
    const legMidX = Math.round((legStartX + legEndX) / 2);
    const yBase = 150 + (index % 2 === 1 ? 65 : 0);

    const depMin = parseTimeToMinutes(leg.departureTime);
    const arrMin = parseTimeToMinutes(leg.arrivalTime);
    const duration =
      depMin !== null && arrMin !== null
        ? arrMin +
          Math.max(0, leg.arrivalDayOffset - leg.departureDayOffset) * 1440 -
          depMin
        : null;

    const routeId = `leg-route-${leg.id}`;
    const hasDelay = leg.estimatedDelayMinutes > 0;
    const estimatedArrival =
      leg.estimatedArrivalTime ??
      (hasDelay
        ? addMinutesToClock(leg.arrivalTime, leg.estimatedDelayMinutes)
        : leg.lastUpdatedAt
          ? leg.arrivalTime
          : null);

    const stations: RailwayStation[] = [
      {
        stationCode: leg.departureStationCode ?? `L${index + 1}A`,
        stationName: leg.departureStation,
        sequence: 1,
        x: legStartX,
        y: index === 0 ? 150 : yBase,
        isInterchange: index > 0,
        scheduledDeparture: leg.departureTime,
        status: index > 0 ? "INTERCHANGE" : "PASSED",
      },
      {
        stationCode: "MID",
        stationName: "En Route",
        sequence: 2,
        x: legMidX,
        y: yBase,
        status: leg.lastUpdatedAt ? "CURRENT" : "UNKNOWN",
      },
      {
        stationCode: leg.arrivalStationCode ?? `L${index + 1}B`,
        stationName: leg.arrivalStation,
        sequence: 3,
        x: legEndX,
        y: index < journey.legs.length - 1 ? 150 : 150,
        isInterchange: index < journey.legs.length - 1,
        scheduledArrival: leg.arrivalTime,
        actualArrival: estimatedArrival ?? undefined,
        status: index < journey.legs.length - 1 ? "INTERCHANGE" : "UPCOMING",
      },
    ];

    routes.push({
      routeId,
      routeName: `Leg ${index + 1} · ${leg.trainNumber} (${leg.departureStation} → ${leg.arrivalStation})`,
      color: ROUTE_COLORS[index % ROUTE_COLORS.length],
      durationLabel:
        duration !== null && duration > 0
          ? formatMinutesDuration(duration)
          : "Scheduled",
      isPrimaryJourneyRoute: true,
      dataSource: leg.source,
      stations,
      trainNumber: leg.trainNumber,
      trainName: leg.trainName,
      delayMinutes: leg.estimatedDelayMinutes,
    });

    trains.push({
      trainNumber: leg.trainNumber,
      trainName: leg.trainName,
      routeId,
      currentStation: leg.lastUpdatedAt ? leg.departureStation : null,
      currentStationCode: leg.lastUpdatedAt
        ? (leg.departureStationCode ?? null)
        : null,
      nextStation: leg.arrivalStation,
      nextStationCode: leg.arrivalStationCode ?? null,
      delayMinutes: leg.estimatedDelayMinutes,
      scheduledArrival: leg.arrivalTime,
      estimatedArrival,
      scheduledDeparture: leg.departureTime,
      status: !leg.lastUpdatedAt && !hasDelay
        ? leg.source === "DEMO"
          ? hasDelay
            ? "DELAYED"
            : "ON_TIME"
          : "POSITION_UNAVAILABLE"
        : hasDelay
          ? "DELAYED"
          : "RUNNING",
      lastUpdatedAt: leg.lastUpdatedAt ?? null,
      dataSource: leg.source,
      positionConfidence:
        leg.source === "THIRD_PARTY_LIVE"
          ? "MEDIUM"
          : leg.source === "DEMO"
            ? "LOW"
            : "UNAVAILABLE",
      progressRatio: leg.lastUpdatedAt || leg.source === "DEMO" ? 0.5 : null,
    });
  }

  let overallRiskLevel: RiskLevel | null = null;
  for (let index = 0; index < journey.legs.length - 1; index += 1) {
    const prev = journey.legs[index];
    const next = journey.legs[index + 1];
    const calc = calculateConnectionRisk({
      previousArrivalTime: prev.arrivalTime,
      nextDepartureTime: next.departureTime,
      previousArrivalDayOffset: prev.arrivalDayOffset,
      nextDepartureDayOffset: next.departureDayOffset,
      estimatedDelayMinutes: prev.estimatedDelayMinutes,
      transferBufferMinutes: prev.transferBufferMinutes,
      source: prev.source,
      connectingStation: prev.arrivalStation,
    });

    const risk = calc.ok ? calc.data : null;
    if (
      risk &&
      (overallRiskLevel === null ||
        RISK_LEVEL_PRIORITY[risk.riskLevel] >
          RISK_LEVEL_PRIORITY[overallRiskLevel])
    ) {
      overallRiskLevel = risk.riskLevel;
    }

    connections.push({
      id: `conn-${prev.id}-${next.id}`,
      fromRouteId: `leg-route-${prev.id}`,
      toRouteId: `leg-route-${next.id}`,
      fromTrainNumber: prev.trainNumber,
      toTrainNumber: next.trainNumber,
      connectingStation: prev.arrivalStation,
      connectingStationCode: prev.arrivalStationCode ?? "JNC",
      previousScheduledArrival: prev.arrivalTime,
      previousEstimatedArrival:
        prev.estimatedArrivalTime ??
        addMinutesToClock(prev.arrivalTime, prev.estimatedDelayMinutes),
      nextScheduledDeparture: next.departureTime,
      transferBufferMinutes: prev.transferBufferMinutes,
      risk,
    });
  }

  return {
    title: journey.name,
    subtitle: `${journey.startStation} → ${journey.destinationStation} · ${journey.travelDate}`,
    dataSource: journey.legs[0]?.source ?? "MANUAL",
    routes,
    trains,
    connections,
    overallRiskLevel,
  };
}

export const DEFAULT_SIMULATION_PARAMETERS: SimulationParameters = {
  fogIntensity: "CLEAR",
  trainDelays: {},
  transferBufferMinutes: 10,
  stoppageMinutes: 0,
  unexpectedDelayMinutes: 0,
  routeDisrupted: false,
  cancelledConnectionIds: [],
};

export const SIMULATION_PRESETS: readonly SimulationScenarioPreset[] = [
  {
    id: "normal-winter",
    name: "Normal Winter Travel",
    description: "Clear visibility with scheduled timings and 10m buffer.",
    parameters: { ...DEFAULT_SIMULATION_PARAMETERS },
  },
  {
    id: "light-fog",
    name: "Light Fog",
    description: "Light morning fog (+8m) narrowing comfortable buffers.",
    parameters: {
      ...DEFAULT_SIMULATION_PARAMETERS,
      fogIntensity: "LIGHT",
    },
  },
  {
    id: "dense-fog",
    name: "Dense Fog",
    description: "Dense winter fog (+28m) across northern corridor routes.",
    parameters: {
      ...DEFAULT_SIMULATION_PARAMETERS,
      fogIntensity: "DENSE",
    },
  },
  {
    id: "first-train-delayed",
    name: "First Train Delayed",
    description: "First train delayed by 18 minutes; Prayagraj margin drops to 2m.",
    parameters: {
      ...DEFAULT_SIMULATION_PARAMETERS,
      trainDelays: { "12345": 18 },
    },
  },
  {
    id: "multiple-delays",
    name: "Multiple Train Delays",
    description: "Moderate fog plus delays on multiple corridor trains.",
    parameters: {
      ...DEFAULT_SIMULATION_PARAMETERS,
      fogIntensity: "MODERATE",
      trainDelays: { "12345": 10, "54321": 15 },
    },
  },
  {
    id: "missed-connection",
    name: "Missed Connection",
    description: "Heavy delay causes negative margin at the transfer junction.",
    parameters: {
      ...DEFAULT_SIMULATION_PARAMETERS,
      fogIntensity: "DENSE",
      trainDelays: { "12345": 15 },
    },
  },
  {
    id: "alternative-route",
    name: "Alternative Route Available",
    description: "Compare Route A shortfall against Route B backup.",
    parameters: {
      ...DEFAULT_SIMULATION_PARAMETERS,
      fogIntensity: "MODERATE",
      trainDelays: { "12345": 12 },
    },
  },
  {
    id: "severe-disruption",
    name: "Severe Railway Disruption",
    description: "Extreme fog (+45m), route disruption, and extended stoppage.",
    parameters: {
      ...DEFAULT_SIMULATION_PARAMETERS,
      fogIntensity: "EXTREME",
      stoppageMinutes: 10,
      unexpectedDelayMinutes: 15,
      routeDisrupted: true,
    },
  },
] as const;

export function runRailwaySimulation(
  baseNetwork: RailwayNetworkModel,
  params: SimulationParameters
): SimulationOutcome {
  const fogDelay = FOG_DELAY_PENALTY_MINUTES[params.fogIntensity];
  const disruptionPenalty = params.routeDisrupted ? 15 : 0;

  const afterTrains: TrainLivePosition[] = baseNetwork.trains.map((train) => {
    const manualTrainDelay = params.trainDelays[train.trainNumber] ?? 0;
    const totalDelay =
      train.delayMinutes +
      manualTrainDelay +
      fogDelay +
      params.stoppageMinutes +
      params.unexpectedDelayMinutes +
      disruptionPenalty;

    return {
      ...train,
      delayMinutes: totalDelay,
      estimatedArrival: addMinutesToClock(train.scheduledArrival, totalDelay),
      status: totalDelay > 0 ? "DELAYED" : "ON_TIME",
      lastUpdatedAt: "Simulated Scenario",
    };
  });

  const trainMap = new Map(
    afterTrains.map((train) => [train.trainNumber, train])
  );

  const afterRoutes: RailwayRoute[] = baseNetwork.routes.map((route) => {
    const updatedTrain = trainMap.get(route.trainNumber);
    return {
      ...route,
      delayMinutes: updatedTrain?.delayMinutes ?? route.delayMinutes,
    };
  });

  let overallRisk: RiskLevel | null = null;
  let riskyCount = 0;
  let missedCount = 0;
  let mostCritical: RailwayConnectionLink | null = null;

  const afterConnections: RailwayConnectionLink[] =
    baseNetwork.connections.map((conn) => {
      const fromTrain = trainMap.get(conn.fromTrainNumber);
      const delayForConn = fromTrain?.delayMinutes ?? 0;
      const isCancelled = params.cancelledConnectionIds.includes(conn.id);

      const calc = calculateConnectionRisk({
        previousArrivalTime: conn.previousScheduledArrival,
        nextDepartureTime: conn.nextScheduledDeparture,
        estimatedDelayMinutes: delayForConn,
        transferBufferMinutes: params.transferBufferMinutes,
        source: baseNetwork.dataSource,
        connectingStation: conn.connectingStation,
      });

      const risk = calc.ok ? calc.data : null;
      const effectiveRisk: RiskLevel | null = isCancelled
        ? "CRITICAL"
        : (risk?.riskLevel ?? null);

      if (
        effectiveRisk &&
        (overallRisk === null ||
          RISK_LEVEL_PRIORITY[effectiveRisk] > RISK_LEVEL_PRIORITY[overallRisk])
      ) {
        overallRisk = effectiveRisk;
      }

      if (
        effectiveRisk === "MODERATE" ||
        effectiveRisk === "HIGH" ||
        effectiveRisk === "CRITICAL"
      ) {
        riskyCount += 1;
      }

      if (
        isCancelled ||
        (risk && risk.remainingMarginMinutes < 0)
      ) {
        missedCount += 1;
      }

      const updatedConn: RailwayConnectionLink = {
        ...conn,
        previousEstimatedArrival: addMinutesToClock(
          conn.previousScheduledArrival,
          delayForConn
        ),
        transferBufferMinutes: params.transferBufferMinutes,
        risk:
          isCancelled && risk
            ? {
                ...risk,
                riskLevel: "CRITICAL",
                riskScore: 100,
                explanation: `Simulated connection cancellation at ${conn.connectingStation}.`,
                recommendation:
                  "Switch to an alternative route or reschedule.",
              }
            : risk,
        cancelled: isCancelled,
      };

      if (
        mostCritical === null ||
        (updatedConn.risk &&
          (!mostCritical.risk ||
            updatedConn.risk.remainingMarginMinutes <
              mostCritical.risk.remainingMarginMinutes))
      ) {
        mostCritical = updatedConn;
      }

      return updatedConn;
    });

  const beforeConn = baseNetwork.connections[0] ?? null;
  const afterConn = afterConnections[0] ?? null;
  const primaryAfterTrain = afterTrains[afterTrains.length - 1] ?? afterTrains[0];
  const primaryBeforeTrain =
    baseNetwork.trains[baseNetwork.trains.length - 1] ?? baseNetwork.trains[0];

  const totalDelay = Math.max(...afterTrains.map((train) => train.delayMinutes), 0);
  const affectedTrains = afterTrains.filter(
    (train) => train.delayMinutes > 0
  ).length;

  const origArr = primaryBeforeTrain?.scheduledArrival ?? "18:45";
  const simArr = primaryAfterTrain?.estimatedArrival ?? origArr;

  const explanation = afterConn?.risk
    ? `Fog (${FOG_LABELS[params.fogIntensity]}) and train delays result in ${
        afterConn.risk.remainingMarginMinutes
      } min margin at ${afterConn.connectingStation}. Connection risk is ${
        afterConn.risk.riskLevel
      }.`
    : `Simulated ${totalDelay} min delay across ${affectedTrains} ${
        affectedTrains === 1 ? "train" : "trains"
      }.`;

  return {
    beforeNetwork: baseNetwork,
    afterNetwork: {
      ...baseNetwork,
      routes: afterRoutes,
      trains: afterTrains,
      connections: afterConnections,
      overallRiskLevel: overallRisk,
    },
    comparison: {
      originalMarginMinutes: beforeConn?.risk?.remainingMarginMinutes ?? null,
      simulatedMarginMinutes: afterConn?.risk?.remainingMarginMinutes ?? null,
      originalRisk: beforeConn?.risk?.riskLevel ?? null,
      simulatedRisk: afterConn?.risk?.riskLevel ?? null,
      destinationArrivalDeltaMinutes:
        (primaryAfterTrain?.delayMinutes ?? 0) -
        (primaryBeforeTrain?.delayMinutes ?? 0),
      originalDestinationArrival: origArr,
      simulatedDestinationArrival: simArr,
    },
    affectedTrainsCount: affectedTrains,
    riskyConnectionsCount: riskyCount,
    missedConnectionsCount: missedCount,
    totalEstimatedDelayMinutes: totalDelay,
    mostCriticalConnection: mostCritical,
    explanation,
  };
}
