import {
  calculateConnectionRisk,
  evaluateJourneyConnections,
} from "@/features/risk-engine/services/connectionRiskEngine";
import type {
  AsyncDelayReportRepository,
  AsyncJourneyRepository,
} from "@/infrastructure/aws/dynamodb/types";
import {
  type ApiGatewayEvent,
  type ApiGatewayResponse,
  type ResponseOptions,
  emptyResponse,
  errorResponse,
  getHttpMethod,
  getRequestPath,
  jsonResponse,
  parseJsonBody,
} from "@/infrastructure/aws/lambda/http";
import {
  validateDelayReportPayload,
  validateJourneyPayload,
  validateRiskCalculatePayload,
} from "@/infrastructure/aws/lambda/validators";
import type { Journey } from "@/types/journey";

export interface LambdaHandlerDependencies {
  journeyRepository: AsyncJourneyRepository;
  reportRepository: AsyncDelayReportRepository;
  responseOptions?: ResponseOptions;
}

function withRiskSummary(journey: Journey) {
  const evaluation = evaluateJourneyConnections(journey);
  return {
    ...journey,
    riskEvaluation: evaluation.ok ? evaluation.data : null,
  };
}

function extractPathSegment(
  path: string,
  prefix: string
): string | null {
  if (!path.startsWith(prefix)) {
    return null;
  }
  const rest = path.slice(prefix.length);
  if (rest.length === 0 || rest.includes("/")) {
    return null;
  }
  try {
    return decodeURIComponent(rest);
  } catch {
    return null;
  }
}

export function createApiGatewayHandler(deps: LambdaHandlerDependencies) {
  const options = deps.responseOptions ?? {};

  async function handleCreateJourney(
    event: ApiGatewayEvent
  ): Promise<ApiGatewayResponse> {
    const parsed = parseJsonBody(event.body);
    if (!parsed.ok) {
      return errorResponse(400, parsed.error, options);
    }

    const validated = validateJourneyPayload(parsed.value);
    if (!validated.ok) {
      return errorResponse(400, validated.error, options);
    }

    const saved = await deps.journeyRepository.save(validated.value);
    return jsonResponse(201, withRiskSummary(saved), options);
  }

  async function handleListJourneys(): Promise<ApiGatewayResponse> {
    const journeys = await deps.journeyRepository.list();
    return jsonResponse(
      200,
      { items: journeys.map(withRiskSummary), count: journeys.length },
      options
    );
  }

  async function handleGetJourney(
    journeyId: string
  ): Promise<ApiGatewayResponse> {
    const journey = await deps.journeyRepository.getById(journeyId);
    if (!journey) {
      return errorResponse(
        404,
        { code: "NOT_FOUND", message: `Journey "${journeyId}" was not found.` },
        options
      );
    }
    return jsonResponse(200, withRiskSummary(journey), options);
  }

  async function handleUpdateJourney(
    journeyId: string,
    event: ApiGatewayEvent
  ): Promise<ApiGatewayResponse> {
    const existing = await deps.journeyRepository.getById(journeyId);
    if (!existing) {
      return errorResponse(
        404,
        { code: "NOT_FOUND", message: `Journey "${journeyId}" was not found.` },
        options
      );
    }

    const parsed = parseJsonBody(event.body);
    if (!parsed.ok) {
      return errorResponse(400, parsed.error, options);
    }

    const validated = validateJourneyPayload(parsed.value, {
      id: existing.id,
      createdAt: existing.createdAt,
    });
    if (!validated.ok) {
      return errorResponse(400, validated.error, options);
    }

    const saved = await deps.journeyRepository.save(validated.value);
    return jsonResponse(200, withRiskSummary(saved), options);
  }

  async function handleDeleteJourney(
    journeyId: string
  ): Promise<ApiGatewayResponse> {
    const existing = await deps.journeyRepository.getById(journeyId);
    if (!existing) {
      return errorResponse(
        404,
        { code: "NOT_FOUND", message: `Journey "${journeyId}" was not found.` },
        options
      );
    }

    await deps.journeyRepository.remove(journeyId);
    return emptyResponse(204, options);
  }

  async function handleCalculateRisk(
    event: ApiGatewayEvent
  ): Promise<ApiGatewayResponse> {
    const parsed = parseJsonBody(event.body);
    if (!parsed.ok) {
      return errorResponse(400, parsed.error, options);
    }

    const validated = validateRiskCalculatePayload(parsed.value);
    if (!validated.ok) {
      return errorResponse(400, validated.error, options);
    }

    const result = calculateConnectionRisk(validated.value);
    if (!result.ok) {
      return errorResponse(
        400,
        {
          code: result.error.code,
          message: result.error.message,
          details: result.error.field ? { field: result.error.field } : undefined,
        },
        options
      );
    }

    return jsonResponse(200, result.data, options);
  }

  async function handleCreateReport(
    event: ApiGatewayEvent
  ): Promise<ApiGatewayResponse> {
    const parsed = parseJsonBody(event.body);
    if (!parsed.ok) {
      return errorResponse(400, parsed.error, options);
    }

    const validated = validateDelayReportPayload(parsed.value);
    if (!validated.ok) {
      return errorResponse(400, validated.error, options);
    }

    const saved = await deps.reportRepository.save(validated.value);
    return jsonResponse(201, saved, options);
  }

  async function handleGetReportsByTrain(
    trainNumber: string
  ): Promise<ApiGatewayResponse> {
    const items = await deps.reportRepository.listByTrainNumber(trainNumber);
    return jsonResponse(200, { trainNumber, items, count: items.length }, options);
  }

  return async function handleApiGatewayEvent(
    event: ApiGatewayEvent
  ): Promise<ApiGatewayResponse> {
    const method = getHttpMethod(event);
    const path = getRequestPath(event);

    if (method === "OPTIONS") {
      return emptyResponse(204, options);
    }

    try {
      if (path === "/journeys") {
        if (method === "POST") {
          return await handleCreateJourney(event);
        }
        if (method === "GET") {
          return await handleListJourneys();
        }
        return errorResponse(
          405,
          { code: "METHOD_NOT_ALLOWED", message: `Method ${method} is not allowed on /journeys.` },
          options
        );
      }

      const journeyId =
        event.pathParameters?.id ?? extractPathSegment(path, "/journeys/");
      if (journeyId && path.startsWith("/journeys/")) {
        if (method === "GET") {
          return await handleGetJourney(journeyId);
        }
        if (method === "PUT") {
          return await handleUpdateJourney(journeyId, event);
        }
        if (method === "DELETE") {
          return await handleDeleteJourney(journeyId);
        }
        return errorResponse(
          405,
          { code: "METHOD_NOT_ALLOWED", message: `Method ${method} is not allowed on /journeys/{id}.` },
          options
        );
      }

      if (path === "/risk/calculate") {
        if (method === "POST") {
          return await handleCalculateRisk(event);
        }
        return errorResponse(
          405,
          { code: "METHOD_NOT_ALLOWED", message: `Method ${method} is not allowed on /risk/calculate.` },
          options
        );
      }

      if (path === "/reports") {
        if (method === "POST") {
          return await handleCreateReport(event);
        }
        return errorResponse(
          405,
          { code: "METHOD_NOT_ALLOWED", message: `Method ${method} is not allowed on /reports.` },
          options
        );
      }

      const trainNumber =
        event.pathParameters?.trainNumber ?? extractPathSegment(path, "/reports/");
      if (trainNumber && path.startsWith("/reports/")) {
        if (method === "GET") {
          return await handleGetReportsByTrain(trainNumber);
        }
        return errorResponse(
          405,
          { code: "METHOD_NOT_ALLOWED", message: `Method ${method} is not allowed on /reports/{trainNumber}.` },
          options
        );
      }

      return errorResponse(
        404,
        { code: "ROUTE_NOT_FOUND", message: `No handler registered for ${method} ${path}.` },
        options
      );
    } catch {
      return errorResponse(
        500,
        {
          code: "INTERNAL_ERROR",
          message: "An unexpected server error occurred. Please try again later.",
        },
        options
      );
    }
  };
}
