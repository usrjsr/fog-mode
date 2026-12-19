import {
  normalizeStationName,
  parseTimeToMinutes,
} from "@/features/journeys/services/journeyBuilder";
import type {
  JourneyFormValues,
  JourneyLegValidationErrors,
  JourneyValidationErrors,
  JourneyValidationResult,
} from "@/types/journey";

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const MINUTES_PER_DAY = 24 * 60;

function isValidCalendarDate(value: string): boolean {
  const trimmed = value.trim();
  if (!DATE_PATTERN.test(trimmed)) {
    return false;
  }

  const [yearPart, monthPart, dayPart] = trimmed.split("-");
  const year = Number(yearPart);
  const month = Number(monthPart);
  const day = Number(dayPart);

  const parsed = new Date(Date.UTC(year, month - 1, day));
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

function parseNonNegativeNumber(value: string): number | null {
  const trimmed = value.trim();
  if (trimmed.length === 0) {
    return null;
  }
  const numeric = Number(trimmed);
  if (!Number.isFinite(numeric)) {
    return null;
  }
  return numeric;
}

function countErrors(errors: JourneyValidationErrors): number {
  let total = 0;
  if (errors.name) total += 1;
  if (errors.startStation) total += 1;
  if (errors.destinationStation) total += 1;
  if (errors.travelDate) total += 1;
  if (errors.form) total += 1;

  if (errors.legs) {
    for (const legErrors of Object.values(errors.legs)) {
      total += Object.values(legErrors).filter(Boolean).length;
    }
  }

  return total;
}

export function validateJourneyForm(
  values: JourneyFormValues
): JourneyValidationResult {
  const errors: JourneyValidationErrors = {};
  const legErrorMap: Record<string, JourneyLegValidationErrors> = {};

  const trimmedName = values.name.trim();
  const trimmedStart = values.startStation.trim();
  const trimmedDestination = values.destinationStation.trim();
  const trimmedDate = values.travelDate.trim();

  if (trimmedName.length === 0) {
    errors.name = "Enter a name to identify this journey.";
  }

  if (trimmedStart.length === 0) {
    errors.startStation = "Starting station cannot be empty.";
  }

  if (trimmedDestination.length === 0) {
    errors.destinationStation = "Destination station cannot be empty.";
  }

  if (
    trimmedStart.length > 0 &&
    trimmedDestination.length > 0 &&
    normalizeStationName(trimmedStart) === normalizeStationName(trimmedDestination)
  ) {
    errors.destinationStation =
      "Destination station should differ from starting station.";
  }

  if (!isValidCalendarDate(trimmedDate)) {
    errors.travelDate = "Select a valid travel date (YYYY-MM-DD).";
  }

  if (values.legs.length === 0) {
    errors.form = "Add at least one train leg to plan a journey.";
  }

  for (let index = 0; index < values.legs.length; index += 1) {
    const leg = values.legs[index];
    const legErrors: JourneyLegValidationErrors = {};
    const isLastLeg = index === values.legs.length - 1;

    if (leg.trainNumber.trim().length === 0) {
      legErrors.trainNumber = "Enter a train number.";
    }

    if (leg.trainName.trim().length === 0) {
      legErrors.trainName = "Enter a train name.";
    }

    if (leg.departureStation.trim().length === 0) {
      legErrors.departureStation = "Enter the departure station.";
    }

    if (leg.arrivalStation.trim().length === 0) {
      legErrors.arrivalStation = "Enter the arrival station.";
    }

    if (
      leg.departureStation.trim().length > 0 &&
      leg.arrivalStation.trim().length > 0 &&
      normalizeStationName(leg.departureStation) ===
        normalizeStationName(leg.arrivalStation)
    ) {
      legErrors.arrivalStation =
        "Arrival station must differ from departure station.";
    }

    if (
      index === 0 &&
      trimmedStart.length > 0 &&
      leg.departureStation.trim().length > 0 &&
      normalizeStationName(leg.departureStation) !==
        normalizeStationName(trimmedStart)
    ) {
      legErrors.departureStation = `First leg must depart from ${trimmedStart}.`;
    }

    if (index > 0) {
      const prevLeg = values.legs[index - 1];
      if (
        prevLeg.arrivalStation.trim().length > 0 &&
        leg.departureStation.trim().length > 0 &&
        normalizeStationName(leg.departureStation) !==
          normalizeStationName(prevLeg.arrivalStation)
      ) {
        legErrors.departureStation = `Must match previous arrival station (${prevLeg.arrivalStation.trim()}).`;
      }
    }

    if (
      isLastLeg &&
      trimmedDestination.length > 0 &&
      leg.arrivalStation.trim().length > 0 &&
      normalizeStationName(leg.arrivalStation) !==
        normalizeStationName(trimmedDestination)
    ) {
      legErrors.arrivalStation = `Final leg must arrive at ${trimmedDestination}.`;
    }

    const depMinutes = parseTimeToMinutes(leg.departureTime);
    const arrMinutes = parseTimeToMinutes(leg.arrivalTime);

    if (depMinutes === null) {
      legErrors.departureTime = "Enter a valid departure time (HH:MM).";
    }

    if (arrMinutes === null) {
      legErrors.arrivalTime = "Enter a valid arrival time (HH:MM).";
    }

    if (depMinutes !== null && arrMinutes !== null) {
      const totalArrival = arrMinutes + (leg.arrivesNextDay ? MINUTES_PER_DAY : 0);
      if (totalArrival <= depMinutes) {
        legErrors.arrivalTime =
          "Arrival must be after departure. Enable Next day for overnight trains.";
      }
    }

    const delayValue = parseNonNegativeNumber(leg.estimatedDelayMinutes);
    if (delayValue === null) {
      legErrors.estimatedDelayMinutes = "Enter a valid delay in minutes.";
    } else if (delayValue < 0) {
      legErrors.estimatedDelayMinutes = "Delay cannot be negative.";
    }

    if (!isLastLeg) {
      const bufferValue = parseNonNegativeNumber(leg.transferBufferMinutes);
      if (bufferValue === null) {
        legErrors.transferBufferMinutes =
          "Enter a valid transfer buffer in minutes.";
      } else if (bufferValue < 0) {
        legErrors.transferBufferMinutes = "Transfer buffer cannot be negative.";
      }
    }

    if (Object.values(legErrors).some(Boolean)) {
      legErrorMap[leg.id] = legErrors;
    }
  }

  if (Object.keys(legErrorMap).length > 0) {
    errors.legs = legErrorMap;
  }

  const errorCount = countErrors(errors);
  return {
    isValid: errorCount === 0,
    errors,
    errorCount,
  };
}
