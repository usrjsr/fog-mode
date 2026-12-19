import type {
  ConfidenceLevel,
  DataSource,
  RiskBandMetadata,
  RiskLevel,
  RiskThresholdConfig,
} from "@/types/risk";

export const DEFAULT_RISK_THRESHOLDS: RiskThresholdConfig = {
  safeMinMinutes: 20,
  moderateMinMinutes: 10,
  highMinMinutes: 0,
};

export const RISK_SCORE_BOUNDS = {
  min: 5,
  max: 100,
  safeMax: 29,
  moderateMin: 30,
  moderateMax: 59,
  highMin: 60,
  highMax: 84,
  criticalMin: 85,
  comfortableSafeMarginMinutes: 60,
  severeCriticalMarginMinutes: -15,
} as const;

export const CONFIDENCE_BY_SOURCE: Record<DataSource, ConfidenceLevel> = {
  VERIFIED_EXTERNAL: "HIGH",
  THIRD_PARTY_LIVE: "MEDIUM",
  MANUAL: "MEDIUM",
  DEMO: "LOW",
};

export const RISK_LEVEL_PRIORITY: Record<RiskLevel, number> = {
  SAFE: 0,
  MODERATE: 1,
  HIGH: 2,
  CRITICAL: 3,
};

export const RISK_BANDS: readonly RiskBandMetadata[] = [
  {
    level: "SAFE",
    label: "Safe",
    rangeLabel: `${DEFAULT_RISK_THRESHOLDS.safeMinMinutes} min or more`,
    summary:
      "Comfortable buffer to handle platform transfer and minor schedule drift.",
  },
  {
    level: "MODERATE",
    label: "Moderate",
    rangeLabel: `${DEFAULT_RISK_THRESHOLDS.moderateMinMinutes}–${DEFAULT_RISK_THRESHOLDS.safeMinMinutes - 1} min`,
    summary:
      "Manageable connection, though additional winter fog delay could narrow it quickly.",
  },
  {
    level: "HIGH",
    label: "High Risk",
    rangeLabel: `${DEFAULT_RISK_THRESHOLDS.highMinMinutes}–${DEFAULT_RISK_THRESHOLDS.moderateMinMinutes - 1} min`,
    summary:
      "Tight transfer window. Monitor incoming delay closely and note backup options.",
  },
  {
    level: "CRITICAL",
    label: "Critical",
    rangeLabel: `Below ${DEFAULT_RISK_THRESHOLDS.highMinMinutes} min`,
    summary:
      "Projected arrival leaves no usable transfer time. Consider an alternative connection.",
  },
] as const;

export const RISK_BAND_BY_LEVEL: Record<RiskLevel, RiskBandMetadata> = {
  SAFE: RISK_BANDS[0],
  MODERATE: RISK_BANDS[1],
  HIGH: RISK_BANDS[2],
  CRITICAL: RISK_BANDS[3],
};
