import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildNetworkFromJourney,
  createDemoMultiRouteNetwork,
  runRailwaySimulation,
} from "@/features/simulation/services/railwayNetworkService";
import type { Journey } from "@/types/journey";

describe("railwayNetworkService and simulation", () => {
  it("builds a multi-route demo network with 3 routes and 1 interchange connection", () => {
    const network = createDemoMultiRouteNetwork();
    assert.equal(network.routes.length, 3);
    assert.equal(network.trains.length, 3);
    assert.equal(network.connections.length, 1);
    assert.equal(network.overallRiskLevel, "SAFE");
    assert.equal(network.dataSource, "DEMO");
  });

  it("propagates fog and train delays deterministically through the risk engine", () => {
    const base = createDemoMultiRouteNetwork();

    const firstDelayed = runRailwaySimulation(base, {
      fogIntensity: "CLEAR",
      trainDelays: { "12345": 18 },
      transferBufferMinutes: 10,
      stoppageMinutes: 0,
      unexpectedDelayMinutes: 0,
      routeDisrupted: false,
      cancelledConnectionIds: [],
    });

    assert.equal(firstDelayed.comparison.originalRisk, "SAFE");
    assert.equal(firstDelayed.comparison.originalMarginMinutes, 20);
    assert.equal(firstDelayed.comparison.simulatedMarginMinutes, 2);
    assert.equal(firstDelayed.comparison.simulatedRisk, "HIGH");
    assert.equal(firstDelayed.riskyConnectionsCount, 1);
    assert.equal(firstDelayed.missedConnectionsCount, 0);

    const denseFog = runRailwaySimulation(base, {
      fogIntensity: "DENSE",
      trainDelays: {},
      transferBufferMinutes: 10,
      stoppageMinutes: 0,
      unexpectedDelayMinutes: 0,
      routeDisrupted: false,
      cancelledConnectionIds: [],
    });

    assert.equal(denseFog.comparison.simulatedRisk, "CRITICAL");
    assert.equal(denseFog.missedConnectionsCount, 1);
    assert.match(denseFog.explanation, /Dense Fog/);
  });

  it("maps a saved multi-leg journey into a RailwayNetworkModel", () => {
    const journey: Journey = {
      id: "j-net-1",
      name: "Patna to Delhi",
      startStation: "Patna Junction",
      destinationStation: "New Delhi",
      travelDate: "2026-12-24",
      createdAt: "2026-12-19T10:00:00.000Z",
      updatedAt: "2026-12-19T10:00:00.000Z",
      legs: [
        {
          id: "l-1",
          trainNumber: "12345",
          trainName: "Demo Express",
          departureStation: "Patna Junction",
          arrivalStation: "Prayagraj Junction",
          departureStationCode: "PNBE",
          arrivalStationCode: "PRYJ",
          departureTime: "04:10",
          arrivalTime: "10:30",
          departureDayOffset: 0,
          arrivalDayOffset: 0,
          estimatedDelayMinutes: 15,
          transferBufferMinutes: 10,
          source: "DEMO",
        },
        {
          id: "l-2",
          trainNumber: "54321",
          trainName: "Demo Express",
          departureStation: "Prayagraj Junction",
          arrivalStation: "New Delhi",
          departureStationCode: "PRYJ",
          arrivalStationCode: "NDLS",
          departureTime: "11:00",
          arrivalTime: "18:45",
          departureDayOffset: 0,
          arrivalDayOffset: 0,
          estimatedDelayMinutes: 0,
          transferBufferMinutes: 0,
          source: "DEMO",
        },
      ],
    };

    const model = buildNetworkFromJourney(journey);
    assert.equal(model.routes.length, 2);
    assert.equal(model.connections.length, 1);
    assert.equal(model.overallRiskLevel, "HIGH");
    assert.equal(model.connections[0].risk?.remainingMarginMinutes, 5);
  });
});
