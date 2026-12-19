import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createApiGatewayHandler } from "@/infrastructure/aws/lambda/handlers";
import type {
  AsyncDelayReportRepository,
  AsyncJourneyRepository,
} from "@/infrastructure/aws/dynamodb/types";
import type { Journey } from "@/types/journey";
import type { DelayReport } from "@/types/report";

function createMockRepos() {
  const journeys = new Map<string, Journey>();
  const reports: DelayReport[] = [];

  const journeyRepository: AsyncJourneyRepository = {
    async list() {
      return [...journeys.values()];
    },
    async getById(id) {
      return journeys.get(id) ?? null;
    },
    async save(journey) {
      journeys.set(journey.id, journey);
      return journey;
    },
    async remove(id) {
      journeys.delete(id);
    },
  };

  const reportRepository: AsyncDelayReportRepository = {
    async listAll() {
      return [...reports];
    },
    async listByTrainNumber(trainNumber) {
      return reports
        .filter((item) => item.trainNumber === trainNumber)
        .sort((a, b) => b.reportedAt.localeCompare(a.reportedAt));
    },
    async save(report) {
      reports.push(report);
      return report;
    },
  };

  return { journeyRepository, reportRepository };
}

function validJourneyPayload() {
  return {
    id: "j-lambda-1",
    name: "Patna to Delhi Demo",
    startStation: "Patna Junction",
    destinationStation: "New Delhi",
    travelDate: "2026-12-24",
    legs: [
      {
        id: "leg-1",
        trainNumber: "12345",
        trainName: "Demo Express",
        departureStation: "Patna Junction",
        arrivalStation: "Prayagraj Junction",
        departureTime: "04:10",
        arrivalTime: "10:30",
        arrivesNextDay: false,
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
        arrivesNextDay: false,
        estimatedDelayMinutes: 0,
        transferBufferMinutes: 0,
        source: "DEMO",
      },
    ],
  };
}

describe("API Gateway Lambda handlers", () => {
  it("supports full CRUD lifecycle for /journeys and attaches risk evaluation", async () => {
    const handler = createApiGatewayHandler({
      ...createMockRepos(),
      responseOptions: { allowedOrigin: "https://example.com" },
    });

    const createRes = await handler({
      httpMethod: "POST",
      path: "/journeys",
      body: JSON.stringify(validJourneyPayload()),
    });
    assert.equal(createRes.statusCode, 201);
    assert.equal(
      createRes.headers["Access-Control-Allow-Origin"],
      "https://example.com"
    );
    const created = JSON.parse(createRes.body) as {
      id: string;
      riskEvaluation: { overallRiskLevel: string };
    };
    assert.equal(created.id, "j-lambda-1");
    assert.equal(created.riskEvaluation.overallRiskLevel, "HIGH");

    const listRes = await handler({ httpMethod: "GET", path: "/journeys" });
    assert.equal(listRes.statusCode, 200);
    const listed = JSON.parse(listRes.body) as { count: number };
    assert.equal(listed.count, 1);

    const getRes = await handler({
      httpMethod: "GET",
      path: "/journeys/j-lambda-1",
    });
    assert.equal(getRes.statusCode, 200);

    const updatedPayload = validJourneyPayload();
    updatedPayload.legs[0].estimatedDelayMinutes = 0;
    const putRes = await handler({
      httpMethod: "PUT",
      path: "/journeys/j-lambda-1",
      body: JSON.stringify(updatedPayload),
    });
    assert.equal(putRes.statusCode, 200);
    const updated = JSON.parse(putRes.body) as {
      riskEvaluation: { overallRiskLevel: string };
    };
    assert.equal(updated.riskEvaluation.overallRiskLevel, "SAFE");

    const deleteRes = await handler({
      httpMethod: "DELETE",
      path: "/journeys/j-lambda-1",
    });
    assert.equal(deleteRes.statusCode, 204);

    const missingRes = await handler({
      httpMethod: "GET",
      path: "/journeys/j-lambda-1",
    });
    assert.equal(missingRes.statusCode, 404);
  });

  it("calculates risk via POST /risk/calculate and rejects invalid payloads", async () => {
    const handler = createApiGatewayHandler(createMockRepos());

    const okRes = await handler({
      httpMethod: "POST",
      path: "/risk/calculate",
      body: JSON.stringify({
        previousArrivalTime: "10:30",
        nextDepartureTime: "11:00",
        estimatedDelayMinutes: 15,
        transferBufferMinutes: 10,
        source: "DEMO",
      }),
    });
    assert.equal(okRes.statusCode, 200);
    const risk = JSON.parse(okRes.body) as {
      remainingMarginMinutes: number;
      riskLevel: string;
    };
    assert.equal(risk.remainingMarginMinutes, 5);
    assert.equal(risk.riskLevel, "HIGH");

    const badJsonRes = await handler({
      httpMethod: "POST",
      path: "/risk/calculate",
      body: "{bad json",
    });
    assert.equal(badJsonRes.statusCode, 400);

    const invalidDelayRes = await handler({
      httpMethod: "POST",
      path: "/risk/calculate",
      body: JSON.stringify({
        previousArrivalTime: "10:30",
        nextDepartureTime: "11:00",
        estimatedDelayMinutes: -10,
        transferBufferMinutes: 10,
      }),
    });
    assert.equal(invalidDelayRes.statusCode, 400);
  });

  it("validates reports and blocks spoofed VERIFIED_EXTERNAL submissions", async () => {
    const handler = createApiGatewayHandler(createMockRepos());

    const spoofRes = await handler({
      httpMethod: "POST",
      path: "/reports",
      body: JSON.stringify({
        trainNumber: "12345",
        station: "Prayagraj Junction",
        delayMinutes: 15,
        reportedAt: "2026-12-19T10:30:00.000Z",
        source: "VERIFIED_EXTERNAL",
      }),
    });
    assert.equal(spoofRes.statusCode, 400);

    const createRes = await handler({
      httpMethod: "POST",
      path: "/reports",
      body: JSON.stringify({
        trainNumber: "12345",
        station: "Prayagraj Junction",
        delayMinutes: 15,
        reportedAt: "2026-12-19T10:30:00.000Z",
        source: "MANUAL",
      }),
    });
    assert.equal(createRes.statusCode, 201);

    const fetchRes = await handler({
      httpMethod: "GET",
      path: "/reports/12345",
    });
    assert.equal(fetchRes.statusCode, 200);
    const body = JSON.parse(fetchRes.body) as { count: number };
    assert.equal(body.count, 1);
  });

  it("returns 404, 405, 204 OPTIONS, and sanitized 500 responses", async () => {
    const repos = createMockRepos();
    const handler = createApiGatewayHandler(repos);

    const optionsRes = await handler({
      requestContext: { http: { method: "OPTIONS", path: "/journeys" } },
    });
    assert.equal(optionsRes.statusCode, 204);

    const notFoundRes = await handler({
      httpMethod: "GET",
      path: "/unknown",
    });
    assert.equal(notFoundRes.statusCode, 404);

    const methodNotAllowedRes = await handler({
      httpMethod: "DELETE",
      path: "/risk/calculate",
    });
    assert.equal(methodNotAllowedRes.statusCode, 405);

    const failingHandler = createApiGatewayHandler({
      journeyRepository: {
        ...repos.journeyRepository,
        async list() {
          throw new Error("Sensitive internal database failure");
        },
      },
      reportRepository: repos.reportRepository,
    });

    const errRes = await failingHandler({
      httpMethod: "GET",
      path: "/journeys",
    });
    assert.equal(errRes.statusCode, 500);
    assert.equal(errRes.body.includes("Sensitive"), false);
  });
});
