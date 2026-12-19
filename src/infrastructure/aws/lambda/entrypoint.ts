import { createAwsSdkDynamoDbClient } from "@/infrastructure/aws/dynamodb/awsSdkDynamoClient";
import { DynamoJourneyRepository } from "@/infrastructure/aws/dynamodb/dynamoJourneyRepository";
import { DynamoDelayReportRepository } from "@/infrastructure/aws/dynamodb/dynamoReportRepository";
import { createApiGatewayHandler } from "@/infrastructure/aws/lambda/handlers";
import {
  type ApiGatewayEvent,
  type ApiGatewayResponse,
  errorResponse,
} from "@/infrastructure/aws/lambda/http";

let cachedHandler:
  | ((event: ApiGatewayEvent) => Promise<ApiGatewayResponse>)
  | null = null;

function resolveLambdaHandler():
  | ((event: ApiGatewayEvent) => Promise<ApiGatewayResponse>)
  | null {
  if (cachedHandler) {
    return cachedHandler;
  }

  const journeysTable = process.env.DYNAMODB_JOURNEYS_TABLE?.trim();
  const reportsTable = process.env.DYNAMODB_REPORTS_TABLE?.trim();
  if (!journeysTable || !reportsTable) {
    return null;
  }

  const client = createAwsSdkDynamoDbClient(process.env.AWS_REGION);
  const journeyRepository = new DynamoJourneyRepository(client, journeysTable);
  const reportRepository = new DynamoDelayReportRepository(client, reportsTable);

  cachedHandler = createApiGatewayHandler({
    journeyRepository,
    reportRepository,
    responseOptions: {
      allowedOrigin: process.env.ALLOWED_ORIGIN?.trim() || "*",
    },
  });

  return cachedHandler;
}

export async function handler(
  event: ApiGatewayEvent
): Promise<ApiGatewayResponse> {
  const activeHandler = resolveLambdaHandler();
  if (!activeHandler) {
    return errorResponse(
      500,
      {
        code: "SERVER_MISCONFIGURED",
        message: "Required DynamoDB table environment variables are missing.",
      },
      { allowedOrigin: process.env.ALLOWED_ORIGIN?.trim() || "*" }
    );
  }

  return activeHandler(event);
}
