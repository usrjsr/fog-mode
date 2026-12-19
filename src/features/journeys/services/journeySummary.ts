import { evaluateJourneyConnections } from "@/features/risk-engine/services/connectionRiskEngine";
import type { JourneyRiskEvaluation } from "@/features/risk-engine/types/riskEngine";
import type { Journey, JourneyFormValues } from "@/types/journey";
import type { RiskLevel } from "@/types/risk";

export interface JourneyWithEvaluation {
  journey: Journey;
  evaluation: JourneyRiskEvaluation | null;
  evaluationError: string | null;
}

export interface DashboardSummary {
  totalJourneys: number;
  totalConnections: number;
  safeConnections: number;
  atRiskConnections: number;
  moderateConnections: number;
  highConnections: number;
  criticalConnections: number;
  upcomingJourneys: JourneyWithEvaluation[];
  enrichedJourneys: JourneyWithEvaluation[];
}

export function enrichJourneyWithRisk(journey: Journey): JourneyWithEvaluation {
  const result = evaluateJourneyConnections(journey);
  if (!result.ok) {
    return {
      journey,
      evaluation: null,
      evaluationError: result.error.message,
    };
  }
  return {
    journey,
    evaluation: result.data,
    evaluationError: null,
  };
}

export function buildDashboardSummary(
  journeys: readonly Journey[],
  referenceDateIso?: string
): DashboardSummary {
  const enrichedJourneys = journeys.map(enrichJourneyWithRisk);

  let totalConnections = 0;
  let safeConnections = 0;
  let moderateConnections = 0;
  let highConnections = 0;
  let criticalConnections = 0;

  for (const item of enrichedJourneys) {
    if (!item.evaluation) {
      continue;
    }

    for (const connection of item.evaluation.connections) {
      totalConnections += 1;
      const level: RiskLevel = connection.risk.riskLevel;
      if (level === "SAFE") safeConnections += 1;
      else if (level === "MODERATE") moderateConnections += 1;
      else if (level === "HIGH") highConnections += 1;
      else if (level === "CRITICAL") criticalConnections += 1;
    }
  }

  const upcomingJourneys = enrichedJourneys
    .filter((item) =>
      referenceDateIso ? item.journey.travelDate >= referenceDateIso : true
    )
    .sort((left, right) =>
      left.journey.travelDate.localeCompare(right.journey.travelDate)
    );

  return {
    totalJourneys: journeys.length,
    totalConnections,
    safeConnections,
    atRiskConnections: moderateConnections + highConnections,
    moderateConnections,
    highConnections,
    criticalConnections,
    upcomingJourneys,
    enrichedJourneys,
  };
}

export function journeyToFormValues(journey: Journey): JourneyFormValues {
  return {
    name: journey.name,
    startStation: journey.startStation,
    destinationStation: journey.destinationStation,
    travelDate: journey.travelDate,
    legs: journey.legs.map((leg) => ({
      id: leg.id,
      trainNumber: leg.trainNumber,
      trainName: leg.trainName,
      departureStation: leg.departureStation,
      arrivalStation: leg.arrivalStation,
      departureTime: leg.departureTime,
      arrivalTime: leg.arrivalTime,
      arrivesNextDay: leg.arrivalDayOffset > leg.departureDayOffset,
      estimatedDelayMinutes: String(leg.estimatedDelayMinutes),
      transferBufferMinutes: String(leg.transferBufferMinutes),
      source: leg.source,
    })),
  };
}

export function formatLastUpdated(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return "Unknown";
  }
  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

export function formatTrainSequence(journey: Journey): string {
  return journey.legs.map((leg) => leg.trainNumber).join(" → ");
}
