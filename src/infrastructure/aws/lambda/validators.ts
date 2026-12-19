import { validateJourneyForm } from "@/features/journeys/schemas/journeyValidation";
import { buildJourneyFromForm } from "@/features/journeys/services/journeyBuilder";
import { validateDelayReportForm } from "@/features/reports/schemas/reportValidation";
import type { ConnectionRiskInput } from "@/features/risk-engine/types/riskEngine";
import { isRecord } from "@/infrastructure/aws/lambda/http";
import type { ApiError } from "@/types/api";
import type { Journey, JourneyFormValues, JourneyLegFormValues } from "@/types/journey";
import type { DelayReport, DelayReportFormValues } from "@/types/report";
import type { DataSource } from "@/types/risk";

export type ValidationOutcome<T> =
  | { ok: true; value: T }
  | { ok: false; error: ApiError };

function toStringValue(value: unknown): string {
  if (typeof value === "string") {
    return value;
  }
  if (typeof value === "number" && Number.isFinite(value)) {
    return String(value);
  }
  return "";
}

function parseLegSource(value: unknown): DataSource {
  if (value === "DEMO" || value === "VERIFIED_EXTERNAL") {
    return value;
  }
  return "MANUAL";
}

function parseReportSource(value: unknown): "MANUAL" | "DEMO" | null {
  if (value === "MANUAL" || value === "DEMO") {
    return value;
  }
  if (value === undefined || value === null || value === "") {
    return "MANUAL";
  }
  return null;
}

function toJourneyLegFormValues(raw: unknown, index: number): JourneyLegFormValues | null {
  if (!isRecord(raw)) {
    return null;
  }

  const id = typeof raw.id === "string" && raw.id.trim().length > 0
    ? raw.id.trim()
    : `leg-${index + 1}`;

  const arrivesNextDay =
    raw.arrivesNextDay === true ||
    (typeof raw.arrivalDayOffset === "number" &&
      typeof raw.departureDayOffset === "number" &&
      raw.arrivalDayOffset > raw.departureDayOffset);

  return {
    id,
    trainNumber: toStringValue(raw.trainNumber),
    trainName: toStringValue(raw.trainName),
    departureStation: toStringValue(raw.departureStation),
    arrivalStation: toStringValue(raw.arrivalStation),
    departureTime: toStringValue(raw.departureTime),
    arrivalTime: toStringValue(raw.arrivalTime),
    arrivesNextDay,
    estimatedDelayMinutes: toStringValue(raw.estimatedDelayMinutes ?? 0),
    transferBufferMinutes: toStringValue(raw.transferBufferMinutes ?? 0),
    source: parseLegSource(raw.source),
  };
}

export function validateJourneyPayload(
  payload: unknown,
  existingMeta?: { id: string; createdAt: string }
): ValidationOutcome<Journey> {
  if (!isRecord(payload)) {
    return {
      ok: false,
      error: {
        code: "INVALID_PAYLOAD",
        message: "Journey payload must be a JSON object.",
      },
    };
  }

  if (!Array.isArray(payload.legs) || payload.legs.length === 0) {
    return {
      ok: false,
      error: {
        code: "VALIDATION_ERROR",
        message: "At least one train leg is required.",
      },
    };
  }

  const legs: JourneyLegFormValues[] = [];
  for (let index = 0; index < payload.legs.length; index += 1) {
    const leg = toJourneyLegFormValues(payload.legs[index], index);
    if (!leg) {
      return {
        ok: false,
        error: {
          code: "VALIDATION_ERROR",
          message: `Train leg at index ${index} must be an object.`,
        },
      };
    }
    legs.push(leg);
  }

  const formValues: JourneyFormValues = {
    name: toStringValue(payload.name),
    startStation: toStringValue(payload.startStation),
    destinationStation: toStringValue(payload.destinationStation),
    travelDate: toStringValue(payload.travelDate),
    legs,
  };

  const validation = validateJourneyForm(formValues);
  if (!validation.isValid) {
    return {
      ok: false,
      error: {
        code: "VALIDATION_ERROR",
        message: `Journey validation failed with ${validation.errorCount} ${
          validation.errorCount === 1 ? "issue" : "issues"
        }.`,
        details: validation.errors,
      },
    };
  }

  const built = buildJourneyFromForm(formValues);
  if (existingMeta) {
    return {
      ok: true,
      value: {
        ...built,
        id: existingMeta.id,
        createdAt: existingMeta.createdAt,
      },
    };
  }

  if (typeof payload.id === "string" && payload.id.trim().length > 0) {
    return {
      ok: true,
      value: {
        ...built,
        id: payload.id.trim(),
      },
    };
  }

  return { ok: true, value: built };
}

export function validateRiskCalculatePayload(
  payload: unknown
): ValidationOutcome<ConnectionRiskInput> {
  if (!isRecord(payload)) {
    return {
      ok: false,
      error: {
        code: "INVALID_PAYLOAD",
        message: "Risk calculation payload must be a JSON object.",
      },
    };
  }

  const sourceRaw = payload.source;
  const source: DataSource | undefined =
    sourceRaw === "MANUAL" ||
    sourceRaw === "DEMO" ||
    sourceRaw === "VERIFIED_EXTERNAL"
      ? sourceRaw
      : undefined;

  const input: ConnectionRiskInput = {
    previousArrivalTime:
      typeof payload.previousArrivalTime === "string"
        ? payload.previousArrivalTime
        : "",
    nextDepartureTime:
      typeof payload.nextDepartureTime === "string"
        ? payload.nextDepartureTime
        : "",
    estimatedDelayMinutes:
      typeof payload.estimatedDelayMinutes === "number"
        ? payload.estimatedDelayMinutes
        : Number.NaN,
    transferBufferMinutes:
      typeof payload.transferBufferMinutes === "number"
        ? payload.transferBufferMinutes
        : payload.transferBufferMinutes === null ||
            payload.transferBufferMinutes === undefined
          ? undefined
          : Number.NaN,
    previousArrivalDayOffset:
      typeof payload.previousArrivalDayOffset === "number"
        ? payload.previousArrivalDayOffset
        : undefined,
    nextDepartureDayOffset:
      typeof payload.nextDepartureDayOffset === "number"
        ? payload.nextDepartureDayOffset
        : undefined,
    inferOvernightGap:
      typeof payload.inferOvernightGap === "boolean"
        ? payload.inferOvernightGap
        : undefined,
    source,
    connectingStation:
      typeof payload.connectingStation === "string"
        ? payload.connectingStation
        : undefined,
  };

  return { ok: true, value: input };
}

export function validateDelayReportPayload(
  payload: unknown
): ValidationOutcome<DelayReport> {
  if (!isRecord(payload)) {
    return {
      ok: false,
      error: {
        code: "INVALID_PAYLOAD",
        message: "Delay report payload must be a JSON object.",
      },
    };
  }

  const parsedSource = parseReportSource(payload.source);
  if (!parsedSource) {
    return {
      ok: false,
      error: {
        code: "VALIDATION_ERROR",
        message:
          "Source must be MANUAL or DEMO. Unverified endpoints cannot accept VERIFIED_EXTERNAL reports.",
      },
    };
  }

  const formValues: DelayReportFormValues = {
    trainNumber: toStringValue(payload.trainNumber),
    trainName: toStringValue(payload.trainName),
    station: toStringValue(payload.station),
    delayMinutes: toStringValue(payload.delayMinutes),
    reportedAt:
      typeof payload.reportedAt === "string" && payload.reportedAt.trim().length > 0
        ? payload.reportedAt
        : "",
    source: parsedSource,
    description: toStringValue(payload.description),
  };

  const validation = validateDelayReportForm(formValues);
  if (!validation.isValid) {
    return {
      ok: false,
      error: {
        code: "VALIDATION_ERROR",
        message: `Delay report validation failed with ${validation.errorCount} ${
          validation.errorCount === 1 ? "issue" : "issues"
        }.`,
        details: validation.errors,
      },
    };
  }

  const normalizedIso = new Date(formValues.reportedAt.trim()).toISOString();
  const id =
    typeof payload.id === "string" && payload.id.trim().length > 0
      ? payload.id.trim()
      : typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? `report-${crypto.randomUUID().slice(0, 8)}`
        : `report-${Date.now().toString(36)}`;

  const report: DelayReport = {
    id,
    trainNumber: formValues.trainNumber.trim(),
    station: formValues.station.trim(),
    delayMinutes: Number(formValues.delayMinutes.trim()),
    reportedAt: normalizedIso,
    source: formValues.source,
  };

  if (formValues.trainName.trim().length > 0) {
    report.trainName = formValues.trainName.trim();
  }
  if (formValues.description.trim().length > 0) {
    report.description = formValues.description.trim();
  }

  return { ok: true, value: report };
}
