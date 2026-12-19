import type {
  Journey,
  JourneyFormValues,
  JourneyLeg,
  JourneyLegFormValues,
} from "@/types/journey";

const MINUTES_PER_HOUR = 60;
const MINUTES_PER_DAY = 24 * MINUTES_PER_HOUR;
const TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;

export const DEFAULT_TRANSFER_BUFFER_MINUTES = 10;

export function parseTimeToMinutes(value: string): number | null {
  const trimmed = value.trim();
  const match = TIME_PATTERN.exec(trimmed);
  if (!match) {
    return null;
  }

  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  return hours * MINUTES_PER_HOUR + minutes;
}

export function formatMinutesDuration(totalMinutes: number): string {
  const sign = totalMinutes < 0 ? "−" : "";
  const absolute = Math.abs(Math.round(totalMinutes));
  const hours = Math.floor(absolute / MINUTES_PER_HOUR);
  const minutes = absolute % MINUTES_PER_HOUR;

  if (hours === 0) {
    return `${sign}${minutes}m`;
  }
  if (minutes === 0) {
    return `${sign}${hours}h`;
  }
  return `${sign}${hours}h ${minutes}m`;
}

export function normalizeStationName(value: string): string {
  return value.trim().replace(/\s+/g, " ").toLowerCase();
}

export function createLegId(sequence: number): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `leg-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `leg-${Date.now().toString(36)}-${sequence}`;
}

export function createJourneyId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `journey-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `journey-${Date.now().toString(36)}`;
}

export function createEmptyLeg(
  id: string,
  departureStation = ""
): JourneyLegFormValues {
  return {
    id,
    trainNumber: "",
    trainName: "",
    departureStation,
    arrivalStation: "",
    departureTime: "",
    arrivalTime: "",
    arrivesNextDay: false,
    estimatedDelayMinutes: "0",
    transferBufferMinutes: String(DEFAULT_TRANSFER_BUFFER_MINUTES),
    source: "MANUAL",
  };
}

export function getTodayIsoDate(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function createInitialJourneyForm(): JourneyFormValues {
  return {
    name: "",
    startStation: "",
    destinationStation: "",
    travelDate: "",
    legs: [
      createEmptyLeg("leg-initial-1"),
      createEmptyLeg("leg-initial-2"),
    ],
  };
}

export function createDemoJourneyForm(): JourneyFormValues {
  return {
    name: "Patna to Delhi Winter Demo",
    startStation: "Patna Junction",
    destinationStation: "New Delhi",
    travelDate: getTodayIsoDate(),
    legs: [
      {
        id: "demo-form-leg-1",
        trainNumber: "12345",
        trainName: "Demo Express",
        departureStation: "Patna Junction",
        arrivalStation: "Prayagraj Junction",
        departureTime: "04:10",
        arrivalTime: "10:30",
        arrivesNextDay: false,
        estimatedDelayMinutes: "15",
        transferBufferMinutes: "10",
        source: "DEMO",
      },
      {
        id: "demo-form-leg-2",
        trainNumber: "54321",
        trainName: "Demo Express",
        departureStation: "Prayagraj Junction",
        arrivalStation: "New Delhi",
        departureTime: "11:00",
        arrivalTime: "18:45",
        arrivesNextDay: false,
        estimatedDelayMinutes: "0",
        transferBufferMinutes: "0",
        source: "DEMO",
      },
    ],
  };
}

export function computeLegTimeline(
  legs: readonly JourneyLegFormValues[]
): Array<{
  departureDayOffset: number;
  arrivalDayOffset: number;
  durationMinutes: number | null;
  connectionGapToNextMinutes: number | null;
}> {
  const results: Array<{
    departureDayOffset: number;
    arrivalDayOffset: number;
    durationMinutes: number | null;
    connectionGapToNextMinutes: number | null;
  }> = [];

  let currentDayOffset = 0;

  for (let index = 0; index < legs.length; index += 1) {
    const leg = legs[index];
    const depMinutes = parseTimeToMinutes(leg.departureTime);
    const arrMinutes = parseTimeToMinutes(leg.arrivalTime);

    let departureDayOffset = currentDayOffset;
    if (index > 0 && depMinutes !== null) {
      const prevLeg = legs[index - 1];
      const prevArrMinutes = parseTimeToMinutes(prevLeg.arrivalTime);
      const prevArrDayOffset = results[index - 1].arrivalDayOffset;

      departureDayOffset = prevArrDayOffset;
      if (prevArrMinutes !== null && depMinutes < prevArrMinutes) {
        departureDayOffset = prevArrDayOffset + 1;
      }
    }

    const arrivalDayOffset = leg.arrivesNextDay
      ? departureDayOffset + 1
      : departureDayOffset;

    const absDeparture =
      depMinutes !== null ? departureDayOffset * MINUTES_PER_DAY + depMinutes : null;
    const absArrival =
      arrMinutes !== null ? arrivalDayOffset * MINUTES_PER_DAY + arrMinutes : null;

    const durationMinutes =
      absDeparture !== null && absArrival !== null
        ? absArrival - absDeparture
        : null;

    results.push({
      departureDayOffset,
      arrivalDayOffset,
      durationMinutes,
      connectionGapToNextMinutes: null,
    });

    currentDayOffset = arrivalDayOffset;
  }

  for (let index = 0; index < legs.length - 1; index += 1) {
    const currentArrMinutes = parseTimeToMinutes(legs[index].arrivalTime);
    const nextDepMinutes = parseTimeToMinutes(legs[index + 1].departureTime);
    if (currentArrMinutes !== null && nextDepMinutes !== null) {
      const currentAbsArr =
        results[index].arrivalDayOffset * MINUTES_PER_DAY + currentArrMinutes;
      const nextAbsDep =
        results[index + 1].departureDayOffset * MINUTES_PER_DAY + nextDepMinutes;
      results[index].connectionGapToNextMinutes = nextAbsDep - currentAbsArr;
    }
  }

  return results;
}

export function buildJourneyFromForm(values: JourneyFormValues): Journey {
  const timeline = computeLegTimeline(values.legs);
  const timestamp = new Date().toISOString();

  const legs: JourneyLeg[] = values.legs.map((leg, index) => {
    const isLastLeg = index === values.legs.length - 1;
    return {
      id: leg.id,
      trainNumber: leg.trainNumber.trim(),
      trainName: leg.trainName.trim(),
      departureStation: leg.departureStation.trim(),
      arrivalStation: leg.arrivalStation.trim(),
      departureTime: leg.departureTime.trim(),
      arrivalTime: leg.arrivalTime.trim(),
      departureDayOffset: timeline[index].departureDayOffset,
      arrivalDayOffset: timeline[index].arrivalDayOffset,
      estimatedDelayMinutes: Number(leg.estimatedDelayMinutes),
      transferBufferMinutes: isLastLeg ? 0 : Number(leg.transferBufferMinutes),
      source: leg.source,
    };
  });

  return {
    id: createJourneyId(),
    name: values.name.trim(),
    startStation: values.startStation.trim(),
    destinationStation: values.destinationStation.trim(),
    travelDate: values.travelDate.trim(),
    legs,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}
