import type {
  DelayReport,
  DelayReportFormValues,
  DelayReportValidationErrors,
  DelayReportValidationResult,
} from "@/types/report";

export function validateDelayReportForm(
  values: DelayReportFormValues
): DelayReportValidationResult {
  const errors: DelayReportValidationErrors = {};

  if (values.trainNumber.trim().length === 0) {
    errors.trainNumber = "Enter a train number.";
  }

  if (values.station.trim().length === 0) {
    errors.station = "Enter the reporting station.";
  }

  const trimmedDelay = values.delayMinutes.trim();
  const numericDelay = trimmedDelay.length > 0 ? Number(trimmedDelay) : Number.NaN;
  if (!Number.isFinite(numericDelay)) {
    errors.delayMinutes = "Enter a valid delay in minutes.";
  } else if (numericDelay < 0) {
    errors.delayMinutes = "Delay cannot be negative.";
  }

  const trimmedTimestamp = values.reportedAt.trim();
  if (trimmedTimestamp.length === 0) {
    errors.reportedAt = "Select the report timestamp.";
  } else {
    const parsedDate = new Date(trimmedTimestamp);
    if (Number.isNaN(parsedDate.getTime())) {
      errors.reportedAt = "Enter a valid report date and time.";
    }
  }

  if (values.source !== "MANUAL" && values.source !== "DEMO") {
    errors.source = "Select Manual passenger report or Demonstration sample.";
  }

  const errorCount = Object.values(errors).filter(Boolean).length;
  return {
    isValid: errorCount === 0,
    errors,
    errorCount,
  };
}

export function buildDelayReportFromForm(
  values: DelayReportFormValues
): DelayReport {
  const id =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? `report-${crypto.randomUUID().slice(0, 8)}`
      : `report-${Date.now().toString(36)}`;

  const parsedDate = new Date(values.reportedAt.trim());
  const normalizedIso = Number.isNaN(parsedDate.getTime())
    ? values.reportedAt.trim()
    : parsedDate.toISOString();

  const report: DelayReport = {
    id,
    trainNumber: values.trainNumber.trim(),
    station: values.station.trim(),
    delayMinutes: Number(values.delayMinutes.trim()),
    reportedAt: normalizedIso,
    source: values.source,
  };

  if (values.trainName.trim().length > 0) {
    report.trainName = values.trainName.trim();
  }

  if (values.description.trim().length > 0) {
    report.description = values.description.trim();
  }

  return report;
}
