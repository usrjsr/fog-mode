import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { DynamoJourneyRepository } from "@/infrastructure/aws/dynamodb/dynamoJourneyRepository";
import { DynamoDelayReportRepository } from "@/infrastructure/aws/dynamodb/dynamoReportRepository";
import type {
  DynamoDbClientAdapter,
  DynamoRecord,
} from "@/infrastructure/aws/dynamodb/types";
import type { Journey } from "@/types/journey";
import type { DelayReport } from "@/types/report";

function createInMemoryDynamoClient(): DynamoDbClientAdapter {
  const tables = new Map<string, DynamoRecord[]>();

  function getTable(tableName: string): DynamoRecord[] {
    const existing = tables.get(tableName);
    if (existing) {
      return existing;
    }
    const created: DynamoRecord[] = [];
    tables.set(tableName, created);
    return created;
  }

  return {
    async putItem(tableName, item) {
      const rows = getTable(tableName);
      const filtered = rows.filter((row) => {
        if ("journeyId" in item && "journeyId" in row) {
          return row.journeyId !== item.journeyId;
        }
        if ("trainNumber" in item && "reportedAt" in item) {
          return !(
            row.trainNumber === item.trainNumber &&
            row.reportedAt === item.reportedAt
          );
        }
        return true;
      });
      tables.set(tableName, [...filtered, { ...item }]);
    },
    async getItem(tableName, key) {
      const rows = getTable(tableName);
      return (
        rows.find((row) =>
          Object.entries(key).every(([field, val]) => row[field] === val)
        ) ?? null
      );
    },
    async scanItems(tableName) {
      return [...getTable(tableName)];
    },
    async queryByPartitionKey(tableName, partitionKeyName, partitionKeyValue) {
      return getTable(tableName).filter(
        (row) => row[partitionKeyName] === partitionKeyValue
      );
    },
    async deleteItem(tableName, key) {
      const rows = getTable(tableName);
      tables.set(
        tableName,
        rows.filter(
          (row) => !Object.entries(key).every(([field, val]) => row[field] === val)
        )
      );
    },
  };
}

describe("DynamoDB repositories", () => {
  it("stores, retrieves, lists, and deletes journeys by journeyId", async () => {
    const client = createInMemoryDynamoClient();
    const repo = new DynamoJourneyRepository(client, "FogModeJourneys", "user-1");

    const journey: Journey = {
      id: "j-101",
      name: "Patna to Delhi",
      startStation: "Patna Junction",
      destinationStation: "New Delhi",
      travelDate: "2026-12-25",
      createdAt: "2026-12-19T10:00:00.000Z",
      updatedAt: "2026-12-19T10:00:00.000Z",
      legs: [],
    };

    await repo.save(journey);
    const fetched = await repo.getById("j-101");
    assert.equal(fetched?.name, "Patna to Delhi");

    const listed = await repo.list();
    assert.equal(listed.length, 1);

    await repo.remove("j-101");
    const afterDelete = await repo.getById("j-101");
    assert.equal(afterDelete, null);
  });

  it("stores and queries delay reports by trainNumber sorted newest first", async () => {
    const client = createInMemoryDynamoClient();
    const repo = new DynamoDelayReportRepository(client, "FogModeReports");

    const older: DelayReport = {
      id: "r-1",
      trainNumber: "12345",
      station: "Patna Junction",
      delayMinutes: 10,
      reportedAt: "2026-12-19T08:00:00.000Z",
      source: "MANUAL",
    };

    const newer: DelayReport = {
      id: "r-2",
      trainNumber: "12345",
      station: "Prayagraj Junction",
      delayMinutes: 20,
      reportedAt: "2026-12-19T09:30:00.000Z",
      source: "DEMO",
    };

    await repo.save(older);
    await repo.save(newer);

    const results = await repo.listByTrainNumber("12345");
    assert.equal(results.length, 2);
    assert.equal(results[0].id, "r-2");
    assert.equal(results[1].id, "r-1");
  });
});
