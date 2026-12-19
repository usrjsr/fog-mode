import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  analyzeUnifiedJourney,
  buildLegFromManualInput,
  buildLegFromPnr,
  buildLegFromScheduleSlice,
  finalizeUnifiedJourney,
} from "@/features/journeys/services/unifiedJourneyService";

describe("unifiedJourneyService", () => {
  it("combines PNR, train search, and manual legs into one journey and calculates connections", () => {
    const leg1 = buildLegFromPnr({
      pnr: "1234567890",
      normalized: {
        trainNumber: "12345",
        trainName: "Patna Intercity",
        journeyDate: "2026-12-24",
        boardingStationCode: "PNBE",
        boardingStationName: "Patna Junction",
        destinationStationCode: "PRYJ",
        destinationStationName: "Prayagraj Junction",
        scheduledDepartureTime: "04:10",
        scheduledArrivalTime: "10:30",
        source: "THIRD_PARTY_LIVE",
      },
      schedule: null,
      fallbackDate: "2026-12-24",
      sequence: 1,
    });

    const leg2 = buildLegFromScheduleSlice({
      schedule: {
        trainNumber: "54321",
        trainName: "Prayagraj Express",
        fromStationCode: "PRYJ",
        toStationCode: "NDLS",
        runningDays: "1111111",
        stops: [],
        source: "THIRD_PARTY_LIVE",
      },
      boardingStop: {
        code: "PRYJ",
        name: "Prayagraj Junction",
        arrivalTime: "10:55",
        departureTime: "11:00",
        haltMinutes: 5,
        distanceKm: 0,
        day: 1,
        platform: "1",
      },
      destinationStop: {
        code: "NDLS",
        name: "New Delhi",
        arrivalTime: "18:45",
        departureTime: "",
        haltMinutes: 0,
        distanceKm: 630,
        day: 1,
        platform: "3",
      },
      journeyDate: "2026-12-24",
      sequence: 2,
    });

    const leg3 = buildLegFromManualInput(
      {
        trainNumber: "12951",
        trainName: "Connecting Shuttle",
        journeyDate: "2026-12-24",
        departureStation: "New Delhi",
        arrivalStation: "Kota Jn",
        departureTime: "19:30",
        arrivalTime: "03:15",
        arrivesNextDay: true,
        estimatedDelayMinutes: 0,
        transferBufferMinutes: 0,
        source: "MANUAL",
      },
      3
    );

    const analysis = analyzeUnifiedJourney([leg1, leg2, leg3]);
    assert.equal(analysis.hasInvalidConnections, false);
    assert.equal(analysis.connections.length, 2);
    assert.equal(analysis.connections[0].risk?.connectionGapMinutes, 30);
    assert.equal(analysis.connections[0].risk?.remainingMarginMinutes, 20);
    assert.equal(analysis.connections[0].risk?.riskLevel, "SAFE");
    assert.equal(analysis.connections[1].risk?.connectionGapMinutes, 45);
    assert.equal(analysis.overallRiskLevel, "SAFE");

    const finalized = finalizeUnifiedJourney({
      name: "Mixed Mode Trip",
      startStation: "Patna Junction",
      destinationStation: "Kota Jn",
      travelDate: "2026-12-24",
      legs: [leg1, leg2, leg3],
    });

    assert.equal(finalized.journeySource, "PNR");
    assert.equal(finalized.pnrMasked, "••••••7890");
    assert.equal(finalized.legs.length, 3);
    assert.equal(finalized.legs[2].transferBufferMinutes, 0);
  });

  it("rejects mismatched stations and rebuilds connections after leg removal", () => {
    const leg1 = buildLegFromManualInput(
      {
        trainNumber: "10001",
        trainName: "First Train",
        journeyDate: "2026-12-24",
        departureStation: "Patna Junction",
        arrivalStation: "Prayagraj Junction",
        departureTime: "04:10",
        arrivalTime: "10:30",
        arrivesNextDay: false,
        estimatedDelayMinutes: 0,
        transferBufferMinutes: 10,
        source: "MANUAL",
      },
      1
    );

    const mismatchedLeg = buildLegFromManualInput(
      {
        trainNumber: "10002",
        trainName: "Wrong Station Train",
        journeyDate: "2026-12-24",
        departureStation: "Kanpur Central",
        arrivalStation: "New Delhi",
        departureTime: "11:00",
        arrivalTime: "18:00",
        arrivesNextDay: false,
        estimatedDelayMinutes: 0,
        transferBufferMinutes: 0,
        source: "MANUAL",
      },
      2
    );

    const badAnalysis = analyzeUnifiedJourney([leg1, mismatchedLeg]);
    assert.equal(badAnalysis.hasInvalidConnections, true);
    assert.match(badAnalysis.validationErrors[0], /Station mismatch/);

    const fixedLeg = buildLegFromManualInput(
      {
        trainNumber: "10002",
        trainName: "Fixed Train",
        journeyDate: "2026-12-24",
        departureStation: "Prayagraj Junction",
        arrivalStation: "New Delhi",
        departureTime: "11:00",
        arrivalTime: "18:00",
        arrivesNextDay: false,
        estimatedDelayMinutes: 0,
        transferBufferMinutes: 0,
        source: "MANUAL",
      },
      2,
      mismatchedLeg
    );

    const fixedAnalysis = analyzeUnifiedJourney([leg1, fixedLeg]);
    assert.equal(fixedAnalysis.hasInvalidConnections, false);
    assert.equal(fixedAnalysis.connections[0].risk?.remainingMarginMinutes, 20);
  });
});
