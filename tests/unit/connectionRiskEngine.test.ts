import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  calculateConnectionRisk,
  calculateRiskScore,
  classifyRiskLevel,
  evaluateJourneyConnections,
} from "@/features/risk-engine/services/connectionRiskEngine";
import type {
  ConnectionRisk,
  JourneyRiskEvaluation,
  RiskCalculationError,
  RiskCalculationResult,
  JourneyRiskEvaluationResult,
} from "@/features/risk-engine/types/riskEngine";
import type { Journey } from "@/types/journey";

function expectSuccess(result: RiskCalculationResult): ConnectionRisk {
  if (!result.ok) {
    assert.fail(`Expected success but received ${result.error.code}: ${result.error.message}`);
  }
  return result.data;
}

function expectFailure(result: RiskCalculationResult): RiskCalculationError {
  if (result.ok) {
    assert.fail(`Expected failure but received ${result.data.riskLevel}`);
  }
  return result.error;
}

function expectEvaluationSuccess(
  result: JourneyRiskEvaluationResult
): JourneyRiskEvaluation {
  if (!result.ok) {
    assert.fail(`Expected evaluation success but received ${result.error.code}: ${result.error.message}`);
  }
  return result.data;
}

function expectEvaluationFailure(
  result: JourneyRiskEvaluationResult
): RiskCalculationError {
  if (result.ok) {
    assert.fail("Expected evaluation failure but received success");
  }
  return result.error;
}

function buildTestJourney(overrides: Partial<Journey> = {}): Journey {
  return {
    id: "test-journey-1",
    name: "Patna to Delhi Demo",
    startStation: "Patna Junction",
    destinationStation: "New Delhi",
    travelDate: "2026-12-20",
    createdAt: "2026-12-19T12:00:00.000Z",
    updatedAt: "2026-12-19T12:00:00.000Z",
    legs: [
      {
        id: "leg-1",
        trainNumber: "12345",
        trainName: "Demo Express",
        departureStation: "Patna Junction",
        arrivalStation: "Prayagraj Junction",
        departureTime: "04:10",
        arrivalTime: "10:30",
        departureDayOffset: 0,
        arrivalDayOffset: 0,
        estimatedDelayMinutes: 15,
        transferBufferMinutes: 10,
        source: "DEMO",
      },
      {
        id: "leg-2",
        trainNumber: "54321",
        trainName: "Demo Express",
        departureStation: "Prayagraj Junction",
        arrivalStation: "New Delhi",
        departureTime: "11:00",
        arrivalTime: "18:45",
        departureDayOffset: 0,
        arrivalDayOffset: 0,
        estimatedDelayMinutes: 0,
        transferBufferMinutes: 0,
        source: "DEMO",
      },
    ],
    ...overrides,
  };
}

describe("connectionRiskEngine", () => {
  it("classifies a large connection margin as SAFE", () => {
    const data = expectSuccess(
      calculateConnectionRisk({
        previousArrivalTime: "10:00",
        nextDepartureTime: "11:30",
        estimatedDelayMinutes: 10,
        transferBufferMinutes: 15,
        source: "MANUAL",
      })
    );

    assert.equal(data.connectionGapMinutes, 90);
    assert.equal(data.remainingMarginMinutes, 65);
    assert.equal(data.maxTolerableDelayMinutes, 75);
    assert.equal(data.riskLevel, "SAFE");
    assert.equal(data.confidence, "MEDIUM");
    assert.equal(data.isOvernightConnection, false);
  });

  it("classifies a small connection margin as HIGH risk and matches the Patna demo", () => {
    const data = expectSuccess(
      calculateConnectionRisk({
        previousArrivalTime: "10:30",
        nextDepartureTime: "11:00",
        estimatedDelayMinutes: 15,
        transferBufferMinutes: 10,
        source: "DEMO",
        connectingStation: "Prayagraj Junction",
      })
    );

    assert.equal(data.connectionGapMinutes, 30);
    assert.equal(data.remainingMarginMinutes, 5);
    assert.equal(data.maxTolerableDelayMinutes, 20);
    assert.equal(data.riskLevel, "HIGH");
    assert.equal(data.confidence, "LOW");
    assert.match(data.explanation, /Prayagraj Junction/);
    assert.match(data.explanation, /5 min/);
  });

  it("classifies a zero connection margin as HIGH risk boundary", () => {
    const data = expectSuccess(
      calculateConnectionRisk({
        previousArrivalTime: "10:30",
        nextDepartureTime: "11:00",
        estimatedDelayMinutes: 20,
        transferBufferMinutes: 10,
      })
    );

    assert.equal(data.remainingMarginMinutes, 0);
    assert.equal(data.riskLevel, "HIGH");
    assert.equal(data.riskScore, 84);
  });

  it("classifies a negative connection margin as CRITICAL risk", () => {
    const data = expectSuccess(
      calculateConnectionRisk({
        previousArrivalTime: "10:30",
        nextDepartureTime: "11:00",
        estimatedDelayMinutes: 25,
        transferBufferMinutes: 10,
        source: "VERIFIED_EXTERNAL",
      })
    );

    assert.equal(data.remainingMarginMinutes, -5);
    assert.equal(data.riskLevel, "CRITICAL");
    assert.equal(data.confidence, "HIGH");
    assert.ok(data.riskScore >= 85);
    assert.match(data.explanation, /5 min shortfall/);
  });

  it("handles zero delay cleanly", () => {
    const data = expectSuccess(
      calculateConnectionRisk({
        previousArrivalTime: "09:00",
        nextDepartureTime: "09:40",
        estimatedDelayMinutes: 0,
        transferBufferMinutes: 10,
      })
    );

    assert.equal(data.connectionGapMinutes, 40);
    assert.equal(data.remainingMarginMinutes, 30);
    assert.equal(data.riskLevel, "SAFE");
  });

  it("handles large delays accurately without capping remaining margin", () => {
    const data = expectSuccess(
      calculateConnectionRisk({
        previousArrivalTime: "10:00",
        nextDepartureTime: "10:45",
        estimatedDelayMinutes: 180,
        transferBufferMinutes: 15,
      })
    );

    assert.equal(data.remainingMarginMinutes, -150);
    assert.equal(data.riskLevel, "CRITICAL");
    assert.equal(data.riskScore, 100);
  });

  it("handles overnight connections with inferred and explicit day offsets", () => {
    const inferred = expectSuccess(
      calculateConnectionRisk({
        previousArrivalTime: "23:40",
        nextDepartureTime: "00:25",
        estimatedDelayMinutes: 10,
        transferBufferMinutes: 15,
      })
    );

    assert.equal(inferred.connectionGapMinutes, 45);
    assert.equal(inferred.remainingMarginMinutes, 20);
    assert.equal(inferred.riskLevel, "SAFE");
    assert.equal(inferred.isOvernightConnection, true);

    const explicit = expectSuccess(
      calculateConnectionRisk({
        previousArrivalTime: "23:40",
        nextDepartureTime: "00:25",
        previousArrivalDayOffset: 0,
        nextDepartureDayOffset: 1,
        estimatedDelayMinutes: 20,
        transferBufferMinutes: 15,
      })
    );

    assert.equal(explicit.connectionGapMinutes, 45);
    assert.equal(explicit.remainingMarginMinutes, 10);
    assert.equal(explicit.riskLevel, "MODERATE");
    assert.equal(explicit.isOvernightConnection, true);
  });

  it("rejects invalid or malformed time inputs", () => {
    const badPrevious = expectFailure(
      calculateConnectionRisk({
        previousArrivalTime: "25:10",
        nextDepartureTime: "10:00",
        estimatedDelayMinutes: 0,
        transferBufferMinutes: 10,
      })
    );
    assert.equal(badPrevious.code, "INVALID_TIME");

    const badNext = expectFailure(
      calculateConnectionRisk({
        previousArrivalTime: "09:00",
        nextDepartureTime: "",
        estimatedDelayMinutes: 0,
        transferBufferMinutes: 10,
      })
    );
    assert.equal(badNext.code, "INVALID_TIME");
  });

  it("rejects missing and negative transfer buffers", () => {
    const missing = expectFailure(
      calculateConnectionRisk({
        previousArrivalTime: "09:00",
        nextDepartureTime: "10:00",
        estimatedDelayMinutes: 0,
      })
    );
    assert.equal(missing.code, "MISSING_TRANSFER_BUFFER");

    const negative = expectFailure(
      calculateConnectionRisk({
        previousArrivalTime: "09:00",
        nextDepartureTime: "10:00",
        estimatedDelayMinutes: 0,
        transferBufferMinutes: -5,
      })
    );
    assert.equal(negative.code, "INVALID_TRANSFER_BUFFER");
  });

  it("rejects negative delay values", () => {
    const error = expectFailure(
      calculateConnectionRisk({
        previousArrivalTime: "09:00",
        nextDepartureTime: "10:00",
        estimatedDelayMinutes: -10,
        transferBufferMinutes: 10,
      })
    );
    assert.equal(error.code, "INVALID_DELAY");
  });

  it("rejects invalid train sequences with explicit offsets or mismatched stations", () => {
    const backwards = expectFailure(
      calculateConnectionRisk({
        previousArrivalTime: "12:00",
        nextDepartureTime: "11:00",
        previousArrivalDayOffset: 0,
        nextDepartureDayOffset: 0,
        estimatedDelayMinutes: 0,
        transferBufferMinutes: 10,
      })
    );
    assert.equal(backwards.code, "INVALID_SEQUENCE");

    const journey = buildTestJourney();
    journey.legs[1].departureStation = "Kanpur Central";
    const mismatch = expectEvaluationFailure(evaluateJourneyConnections(journey));
    assert.equal(mismatch.code, "INVALID_SEQUENCE");
  });

  it("evaluates multi-leg journeys and respects custom thresholds", () => {
    const journey = buildTestJourney();
    const evaluation = expectEvaluationSuccess(evaluateJourneyConnections(journey));

    assert.equal(evaluation.connections.length, 1);
    assert.equal(evaluation.overallRiskLevel, "HIGH");
    assert.equal(
      evaluation.tightestConnection?.connectingStation,
      "Prayagraj Junction"
    );

    const customLevel = classifyRiskLevel(15, {
      safeMinMinutes: 15,
      moderateMinMinutes: 8,
      highMinMinutes: 0,
    });
    assert.equal(customLevel, "SAFE");

    const safeScore = calculateRiskScore(60);
    const moderateScore = calculateRiskScore(15);
    const highScore = calculateRiskScore(5);
    const criticalScore = calculateRiskScore(-10);
    assert.ok(safeScore < moderateScore);
    assert.ok(moderateScore < highScore);
    assert.ok(highScore < criticalScore);
  });

  it("returns empty connection summary for a single-leg journey", () => {
    const journey = buildTestJourney();
    journey.legs = [journey.legs[0]];

    const evaluation = expectEvaluationSuccess(evaluateJourneyConnections(journey));
    assert.equal(evaluation.connections.length, 0);
    assert.equal(evaluation.overallRiskLevel, null);
    assert.equal(evaluation.tightestConnection, null);
  });
});
