import type {
  AsyncDelayReportRepository,
  DynamoDbClientAdapter,
  DynamoRecord,
} from "@/infrastructure/aws/dynamodb/types";
import type { DelayReport } from "@/types/report";
import type { DataSource } from "@/types/risk";

interface DynamoDelayReportItem extends DynamoRecord {
  trainNumber: string;
  reportedAt: string;
  reportId: string;
  station: string;
  delayMinutes: number;
  source: DataSource;
  trainName?: string;
  description?: string;
}

function isDataSource(value: unknown): value is DataSource {
  return (
    value === "MANUAL" ||
    value === "DEMO" ||
    value === "THIRD_PARTY_LIVE" ||
    value === "VERIFIED_EXTERNAL"
  );
}

function isReportItem(record: DynamoRecord): record is DynamoDelayReportItem {
  return (
    typeof record.trainNumber === "string" &&
    typeof record.reportedAt === "string" &&
    typeof record.reportId === "string" &&
    typeof record.station === "string" &&
    typeof record.delayMinutes === "number" &&
    isDataSource(record.source)
  );
}

function toReport(item: DynamoDelayReportItem): DelayReport {
  return {
    id: item.reportId,
    trainNumber: item.trainNumber,
    trainName: item.trainName,
    station: item.station,
    delayMinutes: item.delayMinutes,
    reportedAt: item.reportedAt,
    source: item.source,
    description: item.description,
  };
}

function toDynamoItem(report: DelayReport): DynamoDelayReportItem {
  const item: DynamoDelayReportItem = {
    trainNumber: report.trainNumber,
    reportedAt: report.reportedAt,
    reportId: report.id,
    station: report.station,
    delayMinutes: report.delayMinutes,
    source: report.source,
  };
  if (report.trainName) {
    item.trainName = report.trainName;
  }
  if (report.description) {
    item.description = report.description;
  }
  return item;
}

export class DynamoDelayReportRepository implements AsyncDelayReportRepository {
  constructor(
    private readonly client: DynamoDbClientAdapter,
    private readonly tableName: string
  ) {}

  async listAll(): Promise<DelayReport[]> {
    const items = await this.client.scanItems(this.tableName);
    return items
      .filter(isReportItem)
      .map(toReport)
      .sort((left, right) => right.reportedAt.localeCompare(left.reportedAt));
  }

  async listByTrainNumber(trainNumber: string): Promise<DelayReport[]> {
    const items = await this.client.queryByPartitionKey(
      this.tableName,
      "trainNumber",
      trainNumber.trim()
    );
    return items
      .filter(isReportItem)
      .map(toReport)
      .sort((left, right) => right.reportedAt.localeCompare(left.reportedAt));
  }

  async save(report: DelayReport): Promise<DelayReport> {
    await this.client.putItem(this.tableName, toDynamoItem(report));
    return report;
  }
}
