export type RiskLevel = "SAFE" | "MODERATE" | "HIGH" | "CRITICAL";

export type DataSource =
  | "MANUAL"
  | "DEMO"
  | "THIRD_PARTY_LIVE"
  | "VERIFIED_EXTERNAL";

export type ConfidenceLevel = "LOW" | "MEDIUM" | "HIGH";

export interface RiskThresholdConfig {
  safeMinMinutes: number;
  moderateMinMinutes: number;
  highMinMinutes: number;
}

export interface RiskBandMetadata {
  level: RiskLevel;
  label: string;
  rangeLabel: string;
  summary: string;
}
