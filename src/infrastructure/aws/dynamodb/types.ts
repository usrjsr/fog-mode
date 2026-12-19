import type { Journey } from "@/types/journey";
import type { DelayReport } from "@/types/report";

export type DynamoRecord = Record<string, unknown>;

export interface DynamoDbClientAdapter {
  putItem(tableName: string, item: DynamoRecord): Promise<void>;
  getItem(tableName: string, key: DynamoRecord): Promise<DynamoRecord | null>;
  scanItems(tableName: string): Promise<DynamoRecord[]>;
  queryByPartitionKey(
    tableName: string,
    partitionKeyName: string,
    partitionKeyValue: string
  ): Promise<DynamoRecord[]>;
  deleteItem(tableName: string, key: DynamoRecord): Promise<void>;
}

export interface DynamoDbTableConfig {
  journeysTable: string;
  reportsTable: string;
  region?: string;
}

export interface AsyncJourneyRepository {
  list(): Promise<Journey[]>;
  getById(journeyId: string): Promise<Journey | null>;
  save(journey: Journey): Promise<Journey>;
  remove(journeyId: string): Promise<void>;
}

export interface AsyncDelayReportRepository {
  listAll(): Promise<DelayReport[]>;
  listByTrainNumber(trainNumber: string): Promise<DelayReport[]>;
  save(report: DelayReport): Promise<DelayReport>;
}
