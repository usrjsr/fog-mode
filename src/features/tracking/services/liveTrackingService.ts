import {
  DEFAULT_TRANSFER_BUFFER_MINUTES,
  createJourneyId,
  createLegId,
} from "@/features/journeys/services/journeyBuilder";
import { maskPnr } from "@/infrastructure/adapters/lokoRailwayProvider";
import type { Journey, JourneyLeg } from "@/types/journey";
import type {
  NormalizedLiveStatus,
  NormalizedPnr,
  NormalizedScheduleStop,
  NormalizedTrainSchedule,
} from "@/types/railway";

export type DataFreshness = "FRESH" | "AGING" | "STALE" | "UNKNOWN";

export interface FreshnessResult {
  status: DataFreshness;
  ageMinutes: number | null;
  label: string;
}

export function evaluateDataFreshness(
  lastUpdatedIso: string | null | undefined,
  nowMs: number = Date.now()
): FreshnessResult {
  if (!lastUpdatedIso) {
    return { status: "UNKNOWN", ageMinutes: null, label: "Age unknown" };
  }

  const parsedMs = Date.parse(lastUpdatedIso);
  if (Number.isNaN(parsedMs)) {
    return { status: "UNKNOWN", ageMinutes: null, label: "Age unknown" };
  }

  const ageMinutes = Math.max(0, Math.round((nowMs - parsedMs) / 60000));

  if (ageMinutes <= 15) {
    return {
      status: "FRESH",
      ageMinutes,
      label: ageMinutes === 0 ? "Updated just now" : `Updated ${ageMinutes}m ago`,
    };
  }
  if (ageMinutes <= 45) {
    return {
      status: "AGING",
      ageMinutes,
      label: `Updated ${ageMinutes}m ago`,
    };
  }
  return {
    status: "STALE",
    ageMinutes,
    label: `Stale (${ageMinutes}m ago)`,
  };
}

export interface RouteSliceValidation {
  ok: true;
  boardingStop: NormalizedScheduleStop;
  destinationStop: NormalizedScheduleStop;
  intermediateStops: NormalizedScheduleStop[];
}

export function validateRouteStopsSelection(
  schedule: NormalizedTrainSchedule,
  boardingCode: string,
  destinationCode: string
): RouteSliceValidation | { ok: false; message: string } {
  const fromCode = boardingCode.trim().toUpperCase();
  const toCode = destinationCode.trim().toUpperCase();

  const fromIndex = schedule.stops.findIndex(
    (stop) => stop.code.toUpperCase() === fromCode
  );
  if (fromIndex < 0) {
    return {
      ok: false,
      message: `Boarding station "${fromCode}" does not appear on train ${schedule.trainNumber}'s route.`,
    };
  }

  const toIndex = schedule.stops.findIndex(
    (stop) => stop.code.toUpperCase() === toCode
  );
  if (toIndex < 0) {
    return {
      ok: false,
      message: `Destination station "${toCode}" does not appear on train ${schedule.trainNumber}'s route.`,
    };
  }

  if (toIndex <= fromIndex) {
    return {
      ok: false,
      message: "Destination station must come after the boarding station.",
    };
  }

  return {
    ok: true,
    boardingStop: schedule.stops[fromIndex],
    destinationStop: schedule.stops[toIndex],
    intermediateStops: schedule.stops.slice(fromIndex + 1, toIndex),
  };
}

export function buildGeneralTicketJourney(params: {
  schedule: NormalizedTrainSchedule;
  boardingStop: NormalizedScheduleStop;
  destinationStop: NormalizedScheduleStop;
  travelDate: string;
}): Journey {
  const { schedule, boardingStop, destinationStop, travelDate } = params;
  const nowIso = new Date().toISOString();
  const departureTime = boardingStop.departureTime || boardingStop.arrivalTime;
  const arrivalTime = destinationStop.arrivalTime || destinationStop.departureTime;
  const dayOffset = Math.max(0, destinationStop.day - boardingStop.day);

  const leg: JourneyLeg = {
    id: createLegId(1),
    trainNumber: schedule.trainNumber,
    trainName: schedule.trainName,
    departureStation: boardingStop.name,
    arrivalStation: destinationStop.name,
    departureStationCode: boardingStop.code,
    arrivalStationCode: destinationStop.code,
    departureTime,
    arrivalTime,
    departureDayOffset: 0,
    arrivalDayOffset: dayOffset,
    estimatedDelayMinutes: 0,
    transferBufferMinutes: 0,
    source: "THIRD_PARTY_LIVE",
  };

  return {
    id: createJourneyId(),
    name: `${schedule.trainNumber} · ${boardingStop.code} → ${destinationStop.code}`,
    startStation: boardingStop.name,
    destinationStation: destinationStop.name,
    travelDate,
    journeySource: "GENERAL_TICKET",
    legs: [leg],
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

export function buildPnrJourney(params: {
  pnr: string;
  normalized: NormalizedPnr;
  schedule: NormalizedTrainSchedule | null;
}): Journey {
  const { pnr, normalized, schedule } = params;
  const nowIso = new Date().toISOString();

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
  const dayOffset = slice?.ok
    ? Math.max(0, slice.destinationStop.day - slice.boardingStop.day)
    : 0;

  const leg: JourneyLeg = {
    id: createLegId(1),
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
    arrivalDayOffset: dayOffset,
    estimatedDelayMinutes: 0,
    transferBufferMinutes: 0,
    source: "THIRD_PARTY_LIVE",
  };

  const normalizedDate = /^\d{4}-\d{2}-\d{2}$/.test(normalized.journeyDate)
    ? normalized.journeyDate
    : nowIso.slice(0, 10);

  return {
    id: createJourneyId(),
    name: `${normalized.trainNumber} · ${normalized.boardingStationCode} → ${normalized.destinationStationCode}`,
    startStation: leg.departureStation,
    destinationStation: leg.arrivalStation,
    travelDate: normalizedDate,
    journeySource: "PNR",
    pnrMasked: maskPnr(pnr),
    legs: [leg],
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

export function applyLiveStatusToLeg(
  leg: JourneyLeg,
  liveStatus: NormalizedLiveStatus
): JourneyLeg {
  const arrivalCode = leg.arrivalStationCode?.toUpperCase();
  const matchedStop = arrivalCode
    ? liveStatus.stops.find(
        (stop) => stop.stationCode.toUpperCase() === arrivalCode
      )
    : undefined;

  const delayMinutes = matchedStop
    ? Math.max(0, matchedStop.delayInArrivalMinutes)
    : Math.max(0, liveStatus.delayMinutes);

  return {
    ...leg,
    estimatedDelayMinutes: delayMinutes,
    estimatedArrivalTime: matchedStop?.actualArrivalTime || undefined,
    runningStatus: liveStatus.runningStatus,
    lastUpdatedAt: liveStatus.lastUpdatedIso ?? new Date().toISOString(),
    source: "THIRD_PARTY_LIVE",
  };
}

export function enrichLiveStatusWithStationNames(
  status: NormalizedLiveStatus,
  names: Record<string, string>
): NormalizedLiveStatus {
  return {
    ...status,
    currentStationName: status.currentStationCode
      ? (names[status.currentStationCode] ?? status.currentStationCode)
      : null,
    stops: status.stops.map((stop) => ({
      ...stop,
      stationName: names[stop.stationCode] ?? stop.stationCode,
    })),
  };
}

export function mergeLegIntoJourney(
  existing: Journey,
  incomingLeg: JourneyLeg,
  transferBufferMinutes: number = DEFAULT_TRANSFER_BUFFER_MINUTES
): Journey {
  const nowIso = new Date().toISOString();
  const updatedLegs = existing.legs.map((leg, index) =>
    index === existing.legs.length - 1
      ? { ...leg, transferBufferMinutes }
      : leg
  );

  return {
    ...existing,
    destinationStation: incomingLeg.arrivalStation,
    legs: [...updatedLegs, { ...incomingLeg, transferBufferMinutes: 0 }],
    updatedAt: nowIso,
  };
}
