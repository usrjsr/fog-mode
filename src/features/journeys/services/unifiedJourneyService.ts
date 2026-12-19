import {
  DEFAULT_TRANSFER_BUFFER_MINUTES,
  createJourneyId,
  createLegId,
  normalizeStationName,
  parseTimeToMinutes,
} from "@/features/journeys/services/journeyBuilder";
import { RISK_LEVEL_PRIORITY } from "@/features/risk-engine/config/thresholds";
import { calculateConnectionRisk } from "@/features/risk-engine/services/connectionRiskEngine";
import type { ConnectionRisk } from "@/features/risk-engine/types/riskEngine";
import { validateRouteStopsSelection } from "@/features/tracking/services/liveTrackingService";
import { maskPnr } from "@/infrastructure/adapters/lokoRailwayProvider";
import type { Journey, JourneyLeg, JourneySource } from "@/types/journey";
import type {
  NormalizedPnr,
  NormalizedScheduleStop,
  NormalizedTrainSchedule,
} from "@/types/railway";
import type { DataSource, RiskLevel } from "@/types/risk";

export interface UnifiedConnectionItem {
  connectionIndex: number;
  fromLegId: string;
  toLegId: string;
  connectingStation: string;
  transferBufferMinutes: number;
  risk: ConnectionRisk | null;
  error: string | null;
}

export interface UnifiedJourneyAnalysis {
  legs: JourneyLeg[];
  connections: UnifiedConnectionItem[];
  overallRiskLevel: RiskLevel | null;
  hasInvalidConnections: boolean;
  validationErrors: string[];
}

export interface ManualLegInput {
  id?: string;
  trainNumber: string;
  trainName: string;
  journeyDate: string;
  departureStation: string;
  arrivalStation: string;
  departureTime: string;
  arrivalTime: string;
  arrivesNextDay: boolean;
  estimatedDelayMinutes: number;
  transferBufferMinutes: number;
  source: Exclude<DataSource, "VERIFIED_EXTERNAL">;
}

function stationsMatch(previousLeg: JourneyLeg, nextLeg: JourneyLeg): boolean {
  if (
    previousLeg.arrivalStationCode &&
    nextLeg.departureStationCode &&
    previousLeg.arrivalStationCode.trim().toUpperCase() ===
      nextLeg.departureStationCode.trim().toUpperCase()
  ) {
    return true;
  }

  return (
    previousLeg.arrivalStation.trim().length > 0 &&
    nextLeg.departureStation.trim().length > 0 &&
    normalizeStationName(previousLeg.arrivalStation) ===
      normalizeStationName(nextLeg.departureStation)
  );
}

export function buildLegFromPnr(params: {
  pnr: string;
  normalized: NormalizedPnr;
  schedule: NormalizedTrainSchedule | null;
  fallbackDate: string;
  sequence: number;
}): JourneyLeg {
  const { pnr, normalized, schedule, fallbackDate, sequence } = params;
  const slice = schedule
    ? validateRouteStopsSelection(
        schedule,
        normalized.boardingStationCode,
        normalized.destinationStationCode
      )
    : null;

  const departureTime = slice?.ok
    ? slice.boardingStop.departureTime || slice.boardingStop.arrivalTime
    : (normalized.scheduledDepartureTime ?? "00:00");
  const arrivalTime = slice?.ok
    ? slice.destinationStop.arrivalTime || slice.destinationStop.departureTime
    : (normalized.scheduledArrivalTime ?? "23:59");
  const durationOffset = slice?.ok
    ? Math.max(0, slice.destinationStop.day - slice.boardingStop.day)
    : 0;
  const journeyDate = /^\d{4}-\d{2}-\d{2}$/.test(normalized.journeyDate)
    ? normalized.journeyDate
    : fallbackDate;

  return {
    id: createLegId(sequence),
    trainNumber: normalized.trainNumber,
    trainName: normalized.trainName,
    departureStation: slice?.ok
      ? slice.boardingStop.name
      : normalized.boardingStationName,
    arrivalStation: slice?.ok
      ? slice.destinationStop.name
      : normalized.destinationStationName,
    departureStationCode: normalized.boardingStationCode,
    arrivalStationCode: normalized.destinationStationCode,
    departureTime,
    arrivalTime,
    departureDayOffset: 0,
    arrivalDayOffset: durationOffset,
    estimatedDelayMinutes: 0,
    transferBufferMinutes: DEFAULT_TRANSFER_BUFFER_MINUTES,
    journeyDate: journeyDate || undefined,
    inputMethod: "PNR",
    pnrMasked: maskPnr(pnr),
    source: "THIRD_PARTY_LIVE",
  };
}

export function buildLegFromScheduleSlice(params: {
  schedule: NormalizedTrainSchedule;
  boardingStop: NormalizedScheduleStop;
  destinationStop: NormalizedScheduleStop;
  journeyDate: string;
  sequence: number;
  transferBufferMinutes?: number;
}): JourneyLeg {
  const {
    schedule,
    boardingStop,
    destinationStop,
    journeyDate,
    sequence,
    transferBufferMinutes = DEFAULT_TRANSFER_BUFFER_MINUTES,
  } = params;

  const departureTime = boardingStop.departureTime || boardingStop.arrivalTime;
  const arrivalTime = destinationStop.arrivalTime || destinationStop.departureTime;
  const durationOffset = Math.max(0, destinationStop.day - boardingStop.day);

  return {
    id: createLegId(sequence),
    trainNumber: schedule.trainNumber,
    trainName: schedule.trainName,
    departureStation: boardingStop.name,
    arrivalStation: destinationStop.name,
    departureStationCode: boardingStop.code,
    arrivalStationCode: destinationStop.code,
    departureTime,
    arrivalTime,
    departureDayOffset: 0,
    arrivalDayOffset: durationOffset,
    estimatedDelayMinutes: 0,
    transferBufferMinutes,
    journeyDate: journeyDate || undefined,
    inputMethod: "GENERAL_TICKET",
    source: "THIRD_PARTY_LIVE",
  };
}

export function buildLegFromManualInput(
  input: ManualLegInput,
  sequence: number,
  existingLeg?: JourneyLeg
): JourneyLeg {
  return {
    id: input.id ?? existingLeg?.id ?? createLegId(sequence),
    trainNumber: input.trainNumber.trim(),
    trainName: input.trainName.trim(),
    departureStation: input.departureStation.trim(),
    arrivalStation: input.arrivalStation.trim(),
    departureStationCode: existingLeg?.departureStationCode,
    arrivalStationCode: existingLeg?.arrivalStationCode,
    departureTime: input.departureTime.trim(),
    arrivalTime: input.arrivalTime.trim(),
    departureDayOffset: 0,
    arrivalDayOffset: input.arrivesNextDay ? 1 : 0,
    estimatedDelayMinutes: Math.max(0, input.estimatedDelayMinutes),
    transferBufferMinutes: Math.max(0, input.transferBufferMinutes),
    journeyDate: input.journeyDate.trim() || undefined,
    inputMethod:
      existingLeg?.inputMethod ??
      (input.source === "DEMO" ? "DEMO" : "MANUAL"),
    pnrMasked: existingLeg?.pnrMasked,
    runningStatus: existingLeg?.runningStatus,
    lastUpdatedAt: existingLeg?.lastUpdatedAt,
    source: input.source,
  };
}

export function analyzeUnifiedJourney(
  rawLegs: readonly JourneyLeg[]
): UnifiedJourneyAnalysis {
  const normalizedLegs: JourneyLeg[] = [];
  const connections: UnifiedConnectionItem[] = [];
  const validationErrors: string[] = [];

  for (let index = 0; index < rawLegs.length; index += 1) {
    const leg = rawLegs[index];
    const localSpan = Math.max(0, leg.arrivalDayOffset - leg.departureDayOffset);
    const depMinutes = parseTimeToMinutes(leg.departureTime);

    let departureDayOffset = 0;
    if (index > 0) {
      const prevLeg = normalizedLegs[index - 1];
      const prevArrMinutes = parseTimeToMinutes(prevLeg.arrivalTime);
      departureDayOffset = prevLeg.arrivalDayOffset;

      if (
        prevArrMinutes !== null &&
        depMinutes !== null &&
        depMinutes < prevArrMinutes
      ) {
        const sameCalendarDate =
          !leg.journeyDate ||
          !prevLeg.journeyDate ||
          leg.journeyDate === prevLeg.journeyDate;
        if (sameCalendarDate || leg.journeyDate! > prevLeg.journeyDate!) {
          departureDayOffset = prevLeg.arrivalDayOffset + 1;
        }
      }

      if (
        prevLeg.journeyDate &&
        leg.journeyDate &&
        leg.journeyDate > prevLeg.journeyDate
      ) {
        const diffDays = Math.round(
          (Date.parse(leg.journeyDate) - Date.parse(prevLeg.journeyDate)) /
            86400000
        );
        if (diffDays > departureDayOffset) {
          departureDayOffset = diffDays;
        }
      }
    }

    const arrivalDayOffset = departureDayOffset + localSpan;
    const isLastLeg = index === rawLegs.length - 1;

    normalizedLegs.push({
      ...leg,
      departureDayOffset,
      arrivalDayOffset,
      transferBufferMinutes: isLastLeg
        ? 0
        : Math.max(0, leg.transferBufferMinutes ?? DEFAULT_TRANSFER_BUFFER_MINUTES),
    });
  }

  let overallRiskLevel: RiskLevel | null = null;
  let hasInvalidConnections = false;

  for (let index = 0; index < normalizedLegs.length - 1; index += 1) {
    const previousLeg = normalizedLegs[index];
    const nextLeg = normalizedLegs[index + 1];

    if (!stationsMatch(previousLeg, nextLeg)) {
      const message = `Station mismatch: Leg ${index + 1} arrives at "${previousLeg.arrivalStation}" but Leg ${index + 2} departs from "${nextLeg.departureStation}".`;
      hasInvalidConnections = true;
      validationErrors.push(message);
      connections.push({
        connectionIndex: index,
        fromLegId: previousLeg.id,
        toLegId: nextLeg.id,
        connectingStation: previousLeg.arrivalStation,
        transferBufferMinutes: previousLeg.transferBufferMinutes,
        risk: null,
        error: message,
      });
      continue;
    }

    const prevArr = parseTimeToMinutes(previousLeg.arrivalTime);
    const nextDep = parseTimeToMinutes(nextLeg.departureTime);
    if (
      prevArr !== null &&
      nextDep !== null &&
      previousLeg.journeyDate &&
      nextLeg.journeyDate &&
      nextLeg.journeyDate < previousLeg.journeyDate
    ) {
      const message = `Invalid order: Leg ${index + 2} date (${nextLeg.journeyDate}) is earlier than Leg ${index + 1} date (${previousLeg.journeyDate}).`;
      hasInvalidConnections = true;
      validationErrors.push(message);
      connections.push({
        connectionIndex: index,
        fromLegId: previousLeg.id,
        toLegId: nextLeg.id,
        connectingStation: previousLeg.arrivalStation,
        transferBufferMinutes: previousLeg.transferBufferMinutes,
        risk: null,
        error: message,
      });
      continue;
    }

    const calc = calculateConnectionRisk({
      previousArrivalTime: previousLeg.arrivalTime,
      nextDepartureTime: nextLeg.departureTime,
      previousArrivalDayOffset: previousLeg.arrivalDayOffset,
      nextDepartureDayOffset: nextLeg.departureDayOffset,
      estimatedDelayMinutes: previousLeg.estimatedDelayMinutes,
      transferBufferMinutes: previousLeg.transferBufferMinutes,
      source: previousLeg.source,
      connectingStation: previousLeg.arrivalStation,
    });

    if (!calc.ok) {
      hasInvalidConnections = true;
      validationErrors.push(calc.error.message);
      connections.push({
        connectionIndex: index,
        fromLegId: previousLeg.id,
        toLegId: nextLeg.id,
        connectingStation: previousLeg.arrivalStation,
        transferBufferMinutes: previousLeg.transferBufferMinutes,
        risk: null,
        error: calc.error.message,
      });
      continue;
    }

    if (
      overallRiskLevel === null ||
      RISK_LEVEL_PRIORITY[calc.data.riskLevel] >
        RISK_LEVEL_PRIORITY[overallRiskLevel]
    ) {
      overallRiskLevel = calc.data.riskLevel;
    }

    connections.push({
      connectionIndex: index,
      fromLegId: previousLeg.id,
      toLegId: nextLeg.id,
      connectingStation: previousLeg.arrivalStation,
      transferBufferMinutes: previousLeg.transferBufferMinutes,
      risk: calc.data,
      error: null,
    });
  }

  return {
    legs: normalizedLegs,
    connections,
    overallRiskLevel,
    hasInvalidConnections,
    validationErrors,
  };
}

export function deriveJourneySource(legs: readonly JourneyLeg[]): JourneySource {
  if (legs.some((leg) => leg.inputMethod === "PNR")) {
    return "PNR";
  }
  if (legs.some((leg) => leg.inputMethod === "GENERAL_TICKET")) {
    return "GENERAL_TICKET";
  }
  if (legs.length > 0 && legs.every((leg) => leg.source === "DEMO")) {
    return "DEMO";
  }
  return "MANUAL";
}

export function finalizeUnifiedJourney(params: {
  name: string;
  startStation: string;
  destinationStation: string;
  travelDate: string;
  legs: readonly JourneyLeg[];
  existingMeta?: { id: string; createdAt: string };
}): Journey {
  const analysis = analyzeUnifiedJourney(params.legs);
  const nowIso = new Date().toISOString();
  const maskedPnrs = analysis.legs
    .map((leg) => leg.pnrMasked)
    .filter((value): value is string => Boolean(value));

  return {
    id: params.existingMeta?.id ?? createJourneyId(),
    name: params.name.trim(),
    startStation: params.startStation.trim(),
    destinationStation: params.destinationStation.trim(),
    travelDate: params.travelDate.trim(),
    journeySource: deriveJourneySource(analysis.legs),
    pnrMasked: maskedPnrs.length > 0 ? maskedPnrs[0] : undefined,
    legs: analysis.legs,
    createdAt: params.existingMeta?.createdAt ?? nowIso,
    updatedAt: nowIso,
  };
}
