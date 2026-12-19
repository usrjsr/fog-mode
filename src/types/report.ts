import type { DataSource } from "@/types/risk";

export interface DelayReport {
  id: string;
  trainNumber: string;
  trainName?: string;
  station: string;
  delayMinutes: number;
  reportedAt: string;
  source: DataSource;
  description?: string;
}

export interface DelayReportFormValues {
  trainNumber: string;
  trainName: string;
  station: string;
  delayMinutes: string;
  reportedAt: string;
  source: Exclude<DataSource, "VERIFIED_EXTERNAL">;
  description: string;
}

export interface DelayReportValidationErrors {
  trainNumber?: string;
  station?: string;
  delayMinutes?: string;
  reportedAt?: string;
  source?: string;
}

export interface DelayReportValidationResult {
  isValid: boolean;
  errors: DelayReportValidationErrors;
  errorCount: number;
}
