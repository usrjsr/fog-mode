import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { AwsSdkDynamoDbClientAdapter } from "@/infrastructure/aws/dynamodb/awsSdkDynamoClient";
import { handler as lambdaEntrypoint } from "@/infrastructure/aws/lambda/entrypoint";
import {
  createJourneyDataClient,
  resolveStorageMode,
} from "@/lib/storage/journeyRepositoryClient";
import { createReportDataClient } from "@/lib/storage/reportRepositoryClient";
import type { Journey } from "@/types/journey";

describe("AWS SDK DynamoDB adapter, Lambda entrypoint, and frontend sync mode", () => {
  it("delegates put, get, paginated scan, query, and delete to DocumentClient", async () => {
    const sentCommands: unknown[] = [];
    let scanCalls = 0;

    const adapter = new AwsSdkDynamoDbClientAdapter({
      async send(command) {
        sentCommands.push(command);
        const name = (command as { constructor: { name: string } }).constructor.name;
        if (name === "GetCommand") {
          return { Item: { journeyId: "j-1", name: "Test" } };
        }
        if (name === "ScanCommand") {
          scanCalls += 1;
          return scanCalls === 1
            ? { Items: [{ journeyId: "j-1" }], LastEvaluatedKey: { journeyId: "j-1" } }
            : { Items: [{ journeyId: "j-2" }] };
        }
        if (name === "QueryCommand") {
          return { Items: [{ trainNumber: "12345", reportedAt: "2026-12-20T00:00:00.000Z" }] };
        }
        return {};
      },
    });

    await adapter.putItem("Journeys", { journeyId: "j-1" });
    const got = await adapter.getItem("Journeys", { journeyId: "j-1" });
    assert.equal(got?.journeyId, "j-1");

    const scanned = await adapter.scanItems("Journeys");
    assert.equal(scanned.length, 2);

    const queried = await adapter.queryByPartitionKey(
      "DelayReports",
      "trainNumber",
      "12345"
    );
    assert.equal(queried.length, 1);

    await adapter.deleteItem("Journeys", { journeyId: "j-1" });
    assert.equal(sentCommands.length, 6);
  });

  it("returns sanitized 500 when DynamoDB table env vars are missing on Lambda entrypoint", async () => {
    const prevJourneys = process.env.DYNAMODB_JOURNEYS_TABLE;
    const prevReports = process.env.DYNAMODB_REPORTS_TABLE;
    delete process.env.DYNAMODB_JOURNEYS_TABLE;
    delete process.env.DYNAMODB_REPORTS_TABLE;

    try {
      const res = await lambdaEntrypoint({ httpMethod: "GET", path: "/journeys" });
      assert.equal(res.statusCode, 500);
      assert.match(res.body, /SERVER_MISCONFIGURED/);
    } finally {
      if (prevJourneys !== undefined) process.env.DYNAMODB_JOURNEYS_TABLE = prevJourneys;
      if (prevReports !== undefined) process.env.DYNAMODB_REPORTS_TABLE = prevReports;
    }
  });

  it("switches between local mode and AWS mode and surfaces AWS failures without silent fallback", async () => {
    assert.equal(resolveStorageMode(""), "local");
    assert.equal(resolveStorageMode("https://api.example.test"), "aws");

    const localClient = createJourneyDataClient("");
    assert.equal(localClient.mode, "local");
    const localList = await localClient.list();
    assert.equal(localList.ok, true);

    const originalFetch = globalThis.fetch;
    try {
      globalThis.fetch = async () => {
        throw new Error("AWS API Gateway unreachable");
      };

      const awsClient = createJourneyDataClient("https://api.example.test");
      assert.equal(awsClient.mode, "aws");

      const sampleJourney: Journey = {
        id: "j-aws-1",
        name: "Patna to Delhi",
        startStation: "Patna Junction",
        destinationStation: "New Delhi",
        travelDate: "2026-12-24",
        createdAt: "2026-12-20T00:00:00.000Z",
        updatedAt: "2026-12-20T00:00:00.000Z",
        legs: [],
      };

      const failedSave = await awsClient.save(sampleJourney, false);
      assert.equal(failedSave.ok, false);
      if (!failedSave.ok) {
        assert.equal(failedSave.error.code, "NETWORK_ERROR");
      }

      const reportClient = createReportDataClient("https://api.example.test");
      assert.equal(reportClient.mode, "aws");
      const failedReport = await reportClient.listByTrain("12345");
      assert.equal(failedReport.ok, false);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});
