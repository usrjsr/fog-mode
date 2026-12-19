import type {
  AsyncJourneyRepository,
  DynamoDbClientAdapter,
  DynamoRecord,
} from "@/infrastructure/aws/dynamodb/types";
import type { Journey, JourneyLeg } from "@/types/journey";

interface DynamoJourneyItem extends DynamoRecord {
  journeyId: string;
  name: string;
  startStation: string;
  destinationStation: string;
  travelDate: string;
  legs: JourneyLeg[];
  createdAt: string;
  updatedAt: string;
  ownerId?: string;
}

function isJourneyItem(record: DynamoRecord): record is DynamoJourneyItem {
  return (
    typeof record.journeyId === "string" &&
    typeof record.name === "string" &&
    typeof record.startStation === "string" &&
    typeof record.destinationStation === "string" &&
    typeof record.travelDate === "string" &&
    typeof record.createdAt === "string" &&
    typeof record.updatedAt === "string" &&
    Array.isArray(record.legs)
  );
}

function toJourney(item: DynamoJourneyItem): Journey {
  return {
    id: item.journeyId,
    name: item.name,
    startStation: item.startStation,
    destinationStation: item.destinationStation,
    travelDate: item.travelDate,
    legs: item.legs,
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
  };
}

function toDynamoItem(journey: Journey, ownerId?: string): DynamoJourneyItem {
  const item: DynamoJourneyItem = {
    journeyId: journey.id,
    name: journey.name,
    startStation: journey.startStation,
    destinationStation: journey.destinationStation,
    travelDate: journey.travelDate,
    legs: journey.legs,
    createdAt: journey.createdAt,
    updatedAt: journey.updatedAt,
  };
  if (ownerId) {
    item.ownerId = ownerId;
  }
  return item;
}

export class DynamoJourneyRepository implements AsyncJourneyRepository {
  constructor(
    private readonly client: DynamoDbClientAdapter,
    private readonly tableName: string,
    private readonly ownerId?: string
  ) {}

  async list(): Promise<Journey[]> {
    const items = await this.client.scanItems(this.tableName);
    return items.filter(isJourneyItem).map(toJourney);
  }

  async getById(journeyId: string): Promise<Journey | null> {
    const item = await this.client.getItem(this.tableName, { journeyId });
    if (!item || !isJourneyItem(item)) {
      return null;
    }
    return toJourney(item);
  }

  async save(journey: Journey): Promise<Journey> {
    const item = toDynamoItem(journey, this.ownerId);
    await this.client.putItem(this.tableName, item);
    return journey;
  }

  async remove(journeyId: string): Promise<void> {
    await this.client.deleteItem(this.tableName, { journeyId });
  }
}
