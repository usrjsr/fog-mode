import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  DeleteCommand,
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  QueryCommand,
  ScanCommand,
} from "@aws-sdk/lib-dynamodb";
import type {
  DynamoDbClientAdapter,
  DynamoRecord,
} from "@/infrastructure/aws/dynamodb/types";

export interface DocumentClientLike {
  send(command: unknown): Promise<unknown>;
}

export class AwsSdkDynamoDbClientAdapter implements DynamoDbClientAdapter {
  constructor(private readonly docClient: DocumentClientLike) {}

  async putItem(tableName: string, item: DynamoRecord): Promise<void> {
    await this.docClient.send(
      new PutCommand({
        TableName: tableName,
        Item: item,
      })
    );
  }

  async getItem(
    tableName: string,
    key: DynamoRecord
  ): Promise<DynamoRecord | null> {
    const response = (await this.docClient.send(
      new GetCommand({
        TableName: tableName,
        Key: key,
      })
    )) as { Item?: DynamoRecord };
    return response.Item ?? null;
  }

  async scanItems(tableName: string): Promise<DynamoRecord[]> {
    const items: DynamoRecord[] = [];
    let exclusiveStartKey: DynamoRecord | undefined;

    do {
      const response = (await this.docClient.send(
        new ScanCommand({
          TableName: tableName,
          ExclusiveStartKey: exclusiveStartKey,
        })
      )) as {
        Items?: DynamoRecord[];
        LastEvaluatedKey?: DynamoRecord;
      };

      if (response.Items) {
        items.push(...response.Items);
      }
      exclusiveStartKey = response.LastEvaluatedKey;
    } while (exclusiveStartKey);

    return items;
  }

  async queryByPartitionKey(
    tableName: string,
    partitionKeyName: string,
    partitionKeyValue: string
  ): Promise<DynamoRecord[]> {
    const items: DynamoRecord[] = [];
    let exclusiveStartKey: DynamoRecord | undefined;

    do {
      const response = (await this.docClient.send(
        new QueryCommand({
          TableName: tableName,
          KeyConditionExpression: "#pk = :pkVal",
          ExpressionAttributeNames: { "#pk": partitionKeyName },
          ExpressionAttributeValues: { ":pkVal": partitionKeyValue },
          ExclusiveStartKey: exclusiveStartKey,
        })
      )) as {
        Items?: DynamoRecord[];
        LastEvaluatedKey?: DynamoRecord;
      };

      if (response.Items) {
        items.push(...response.Items);
      }
      exclusiveStartKey = response.LastEvaluatedKey;
    } while (exclusiveStartKey);

    return items;
  }

  async deleteItem(tableName: string, key: DynamoRecord): Promise<void> {
    await this.docClient.send(
      new DeleteCommand({
        TableName: tableName,
        Key: key,
      })
    );
  }
}

export function createAwsSdkDynamoDbClient(
  region: string = process.env.AWS_REGION ?? "ap-south-1"
): AwsSdkDynamoDbClientAdapter {
  const baseClient = new DynamoDBClient({ region });
  const docClient = DynamoDBDocumentClient.from(baseClient, {
    marshallOptions: { removeUndefinedValues: true },
  });
  return new AwsSdkDynamoDbClientAdapter(docClient);
}
