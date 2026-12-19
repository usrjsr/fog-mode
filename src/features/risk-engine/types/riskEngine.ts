import type { ConfidenceLevel, DataSource, RiskLevel, RiskThresholdConfig } from "@/types/risk";

export interface ConnectionRiskInput {
  previousArrivalTime: string;
  nextDepartureTime: string;
  estimatedDelayMinutes: number;
  transferBufferMinutes?: number | null;
  previousArrivalDayOffset?: number;
  nextDepartureDayOffset?: number;
  inferOvernightGap?: boolean;
  source?: DataSource;
  connectingStation?: string;
}

export interface ConnectionRisk {
  connectionGapMinutes: number;
  estimatedDelayMinutes: number;
  transferBufferMinutes: number;
  remainingMarginMinutes: number;
  maxTolerableDelayMinutes: number;
  riskLevel: RiskLevel;
  riskScore: number;
  explanation: string;
  recommendation: string;
  confidence: ConfidenceLevel;
  isOvernightConnection: boolean;
}

export type RiskCalculationErrorCode =
  | "INVALID_TIME"
  | "INVALID_DELAY"
  | "MISSING_TRANSFER_BUFFER"
  | "INVALID_TRANSFER_BUFFER"
  | "INVALID_SEQUENCE"
  | "INVALID_DAY_OFFSET";

export interface RiskCalculationError {
  code: RiskCalculationErrorCode;
  message: string;
  field?: string;
}

export type RiskCalculationResult =
  | { ok: true; data: ConnectionRisk }
  | { ok: false; error: RiskCalculationError };

export interface JourneyConnectionEvaluation {
  connectionIndex: number;
  fromLegId: string;
  toLegId: string;
  connectingStation: string;
  risk: ConnectionRisk;
}

export interface JourneyRiskEvaluation {
  connections: JourneyConnectionEvaluation[];
  overallRiskLevel: RiskLevel | null;
  highestRiskScore: number | null;
  tightestConnection: JourneyConnectionEvaluation | null;
}

export type JourneyRiskEvaluationResult =
  | { ok: true; data: JourneyRiskEvaluation }
  | { ok: false; error: RiskCalculationError };

export interface RiskEvaluationOptions {
  thresholds?: RiskThresholdConfig;
}
