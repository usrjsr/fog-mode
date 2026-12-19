import {
  CONFIDENCE_BY_SOURCE,
  DEFAULT_RISK_THRESHOLDS,
  RISK_LEVEL_PRIORITY,
  RISK_SCORE_BOUNDS,
} from "@/features/risk-engine/config/thresholds";
import type {
  ConnectionRisk,
  ConnectionRiskInput,
  JourneyConnectionEvaluation,
  JourneyRiskEvaluationResult,
  RiskCalculationResult,
  RiskEvaluationOptions,
} from "@/features/risk-engine/types/riskEngine";
import type { Journey } from "@/types/journey";
import type { ConfidenceLevel, DataSource, RiskLevel, RiskThresholdConfig } from "@/types/risk";

const MINUTES_PER_HOUR = 60;
const MINUTES_PER_DAY = 24 * MINUTES_PER_HOUR;
const TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;

function parseClockMinutes(value: string): number | null {
  if (typeof value !== "string") {
    return null;
  }
  const match = TIME_PATTERN.exec(value.trim());
  if (!match) {
    return null;
  }
  return Number(match[1]) * MINUTES_PER_HOUR + Number(match[2]);
}

function normalizeStation(value: string): string {
  return value.trim().replace(/\s+/g, " ").toLowerCase();
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function interpolate(
  value: number,
  fromLow: number,
  fromHigh: number,
  toLow: number,
  toHigh: number
): number {
  if (fromHigh === fromLow) {
    return toHigh;
  }
  const ratio = clamp((value - fromLow) / (fromHigh - fromLow), 0, 1);
  return Math.round(toLow + ratio * (toHigh - toLow));
}

export function classifyRiskLevel(
  remainingMarginMinutes: number,
  thresholds: RiskThresholdConfig = DEFAULT_RISK_THRESHOLDS
): RiskLevel {
  if (remainingMarginMinutes >= thresholds.safeMinMinutes) {
    return "SAFE";
  }
  if (remainingMarginMinutes >= thresholds.moderateMinMinutes) {
    return "MODERATE";
  }
  if (remainingMarginMinutes >= thresholds.highMinMinutes) {
    return "HIGH";
  }
  return "CRITICAL";
}

export function calculateRiskScore(
  remainingMarginMinutes: number,
  thresholds: RiskThresholdConfig = DEFAULT_RISK_THRESHOLDS
): number {
  const level = classifyRiskLevel(remainingMarginMinutes, thresholds);

  if (level === "CRITICAL") {
    return interpolate(
      remainingMarginMinutes,
      0,
      RISK_SCORE_BOUNDS.severeCriticalMarginMinutes,
      RISK_SCORE_BOUNDS.criticalMin,
      RISK_SCORE_BOUNDS.max
    );
  }

  if (level === "HIGH") {
    return interpolate(
      remainingMarginMinutes,
      thresholds.moderateMinMinutes,
      thresholds.highMinMinutes,
      RISK_SCORE_BOUNDS.highMin,
      RISK_SCORE_BOUNDS.highMax
    );
  }

  if (level === "MODERATE") {
    return interpolate(
      remainingMarginMinutes,
      thresholds.safeMinMinutes,
      thresholds.moderateMinMinutes,
      RISK_SCORE_BOUNDS.moderateMin,
      RISK_SCORE_BOUNDS.moderateMax
    );
  }

  return interpolate(
    remainingMarginMinutes,
    RISK_SCORE_BOUNDS.comfortableSafeMarginMinutes,
    thresholds.safeMinMinutes,
    RISK_SCORE_BOUNDS.min,
    RISK_SCORE_BOUNDS.safeMax
  );
}

export function resolveConfidence(source: DataSource = "MANUAL"): ConfidenceLevel {
  return CONFIDENCE_BY_SOURCE[source];
}

function buildExplanation(
  gapMinutes: number,
  delayMinutes: number,
  bufferMinutes: number,
  remainingMinutes: number,
  maxTolerableDelayMinutes: number,
  connectingStation?: string
): string {
  const stationClause = connectingStation
    ? ` at ${connectingStation.trim()}`
    : "";

  const marginPhrase =
    remainingMinutes >= 0
      ? `leaving ${remainingMinutes} min of remaining margin`
      : `resulting in a ${Math.abs(remainingMinutes)} min shortfall`;

  const toleranceClause =
    remainingMinutes >= 0
      ? ` Maximum delay before missing the transfer is ${maxTolerableDelayMinutes} min.`
      : ` The transfer buffer is exceeded even before boarding the connecting train.`;

  return `Scheduled connection gap${stationClause} is ${gapMinutes} min. Subtracting ${delayMinutes} min estimated delay and ${bufferMinutes} min transfer buffer, ${marginPhrase}.${toleranceClause}`;
}

function buildRecommendation(
  riskLevel: RiskLevel,
  remainingMinutes: number,
  connectingStation?: string
): string {
  const stationClause = connectingStation
    ? ` at ${connectingStation.trim()}`
    : "";

  switch (riskLevel) {
    case "SAFE":
      return `Connection${stationClause} currently has a comfortable buffer. Re-check delay status closer to departure during winter fog.`;
    case "MODERATE":
      return `Connection${stationClause} is manageable, though additional fog delay could narrow your window. Keep track of platform updates.`;
    case "HIGH":
      return `Connection${stationClause} is tight (${remainingMinutes} min remaining). Prepare for a direct platform transfer and identify a backup train.`;
    case "CRITICAL":
      return `Connection${stationClause} is projected to be missed by ${Math.abs(remainingMinutes)} min. Review alternative connecting trains before travelling.`;
  }
}

function isValidDayOffset(value: number): boolean {
  return Number.isInteger(value) && value >= 0;
}

export function calculateConnectionRisk(
  input: ConnectionRiskInput,
  options: RiskEvaluationOptions = {}
): RiskCalculationResult {
  const thresholds = options.thresholds ?? DEFAULT_RISK_THRESHOLDS;
  const previousMinutes = parseClockMinutes(input.previousArrivalTime);
  const nextMinutes = parseClockMinutes(input.nextDepartureTime);

  if (previousMinutes === null) {
    return {
      ok: false,
      error: {
        code: "INVALID_TIME",
        field: "previousArrivalTime",
        message: "Previous train arrival time must use valid HH:MM format.",
      },
    };
  }

  if (nextMinutes === null) {
    return {
      ok: false,
      error: {
        code: "INVALID_TIME",
        field: "nextDepartureTime",
        message: "Next train departure time must use valid HH:MM format.",
      },
    };
  }

  if (
    typeof input.estimatedDelayMinutes !== "number" ||
    !Number.isFinite(input.estimatedDelayMinutes) ||
    input.estimatedDelayMinutes < 0
  ) {
    return {
      ok: false,
      error: {
        code: "INVALID_DELAY",
        field: "estimatedDelayMinutes",
        message: "Estimated delay must be a non-negative number of minutes.",
      },
    };
  }

  if (
    input.transferBufferMinutes === undefined ||
    input.transferBufferMinutes === null
  ) {
    return {
      ok: false,
      error: {
        code: "MISSING_TRANSFER_BUFFER",
        field: "transferBufferMinutes",
        message: "Transfer buffer in minutes is required to calculate risk.",
      },
    };
  }

  if (
    typeof input.transferBufferMinutes !== "number" ||
    !Number.isFinite(input.transferBufferMinutes) ||
    input.transferBufferMinutes < 0
  ) {
    return {
      ok: false,
      error: {
        code: "INVALID_TRANSFER_BUFFER",
        field: "transferBufferMinutes",
        message: "Transfer buffer must be a non-negative number of minutes.",
      },
    };
  }

  const hasExplicitOffsets =
    input.previousArrivalDayOffset !== undefined ||
    input.nextDepartureDayOffset !== undefined;

  const previousDayOffset = input.previousArrivalDayOffset ?? 0;
  let nextDayOffset = input.nextDepartureDayOffset ?? 0;

  if (!isValidDayOffset(previousDayOffset) || !isValidDayOffset(nextDayOffset)) {
    return {
      ok: false,
      error: {
        code: "INVALID_DAY_OFFSET",
        message: "Day offsets must be non-negative integers.",
      },
    };
  }

  const inferOvernight = input.inferOvernightGap ?? !hasExplicitOffsets;
  if (!hasExplicitOffsets && inferOvernight && nextMinutes < previousMinutes) {
    nextDayOffset = previousDayOffset + 1;
  }

  const previousAbsolute = previousDayOffset * MINUTES_PER_DAY + previousMinutes;
  const nextAbsolute = nextDayOffset * MINUTES_PER_DAY + nextMinutes;
  const connectionGapMinutes = nextAbsolute - previousAbsolute;

  if (connectionGapMinutes < 0) {
    return {
      ok: false,
      error: {
        code: "INVALID_SEQUENCE",
        message:
          "Next train departure cannot be earlier than the previous train arrival.",
      },
    };
  }

  const estimatedDelayMinutes = input.estimatedDelayMinutes;
  const transferBufferMinutes = input.transferBufferMinutes;
  const remainingMarginMinutes =
    connectionGapMinutes - estimatedDelayMinutes - transferBufferMinutes;
  const maxTolerableDelayMinutes = Math.max(
    0,
    connectionGapMinutes - transferBufferMinutes
  );

  const riskLevel = classifyRiskLevel(remainingMarginMinutes, thresholds);
  const riskScore = calculateRiskScore(remainingMarginMinutes, thresholds);
  const confidence = resolveConfidence(input.source ?? "MANUAL");
  const isOvernightConnection = nextDayOffset > previousDayOffset;

  const data: ConnectionRisk = {
    connectionGapMinutes,
    estimatedDelayMinutes,
    transferBufferMinutes,
    remainingMarginMinutes,
    maxTolerableDelayMinutes,
    riskLevel,
    riskScore,
    explanation: buildExplanation(
      connectionGapMinutes,
      estimatedDelayMinutes,
      transferBufferMinutes,
      remainingMarginMinutes,
      maxTolerableDelayMinutes,
      input.connectingStation
    ),
    recommendation: buildRecommendation(
      riskLevel,
      remainingMarginMinutes,
      input.connectingStation
    ),
    confidence,
    isOvernightConnection,
  };

  return { ok: true, data };
}

export function evaluateJourneyConnections(
  journey: Journey,
  options: RiskEvaluationOptions = {}
): JourneyRiskEvaluationResult {
  if (!journey.legs || journey.legs.length < 2) {
    return {
      ok: true,
      data: {
        connections: [],
        overallRiskLevel: null,
        highestRiskScore: null,
        tightestConnection: null,
      },
    };
  }

  const connections: JourneyConnectionEvaluation[] = [];
  let overallRiskLevel: RiskLevel | null = null;
  let highestRiskScore: number | null = null;
  let tightestConnection: JourneyConnectionEvaluation | null = null;

  for (let index = 0; index < journey.legs.length - 1; index += 1) {
    const previousLeg = journey.legs[index];
    const nextLeg = journey.legs[index + 1];

    if (
      previousLeg.arrivalStation.trim().length === 0 ||
      nextLeg.departureStation.trim().length === 0 ||
      normalizeStation(previousLeg.arrivalStation) !==
        normalizeStation(nextLeg.departureStation)
    ) {
      return {
        ok: false,
        error: {
          code: "INVALID_SEQUENCE",
          message: `Station mismatch between leg ${index + 1} arrival (${previousLeg.arrivalStation}) and leg ${index + 2} departure (${nextLeg.departureStation}).`,
        },
      };
    }

    const result = calculateConnectionRisk(
      {
        previousArrivalTime: previousLeg.arrivalTime,
        nextDepartureTime: nextLeg.departureTime,
        previousArrivalDayOffset: previousLeg.arrivalDayOffset,
        nextDepartureDayOffset: nextLeg.departureDayOffset,
        estimatedDelayMinutes: previousLeg.estimatedDelayMinutes,
        transferBufferMinutes: previousLeg.transferBufferMinutes,
        source: previousLeg.source,
        connectingStation: previousLeg.arrivalStation,
      },
      options
    );

    if (!result.ok) {
      return result;
    }

    const evaluation: JourneyConnectionEvaluation = {
      connectionIndex: index,
      fromLegId: previousLeg.id,
      toLegId: nextLeg.id,
      connectingStation: previousLeg.arrivalStation.trim(),
      risk: result.data,
    };

    connections.push(evaluation);

    if (
      overallRiskLevel === null ||
      RISK_LEVEL_PRIORITY[result.data.riskLevel] >
        RISK_LEVEL_PRIORITY[overallRiskLevel]
    ) {
      overallRiskLevel = result.data.riskLevel;
    }

    if (highestRiskScore === null || result.data.riskScore > highestRiskScore) {
      highestRiskScore = result.data.riskScore;
    }

    if (
      tightestConnection === null ||
      result.data.remainingMarginMinutes <
        tightestConnection.risk.remainingMarginMinutes
    ) {
      tightestConnection = evaluation;
    }
  }

  return {
    ok: true,
    data: {
      connections,
      overallRiskLevel,
      highestRiskScore,
      tightestConnection,
    },
  };
}
