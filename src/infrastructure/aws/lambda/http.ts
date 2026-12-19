import type { ApiError } from "@/types/api";

export interface ApiGatewayEvent {
  httpMethod?: string;
  path?: string;
  rawPath?: string;
  pathParameters?: Record<string, string | undefined> | null;
  body?: string | null;
  headers?: Record<string, string | undefined> | null;
  requestContext?: {
    http?: {
      method?: string;
      path?: string;
    };
  };
}

export interface ApiGatewayResponse {
  statusCode: number;
  headers: Record<string, string>;
  body: string;
}

export interface ResponseOptions {
  allowedOrigin?: string;
}

export function buildResponseHeaders(
  options: ResponseOptions = {}
): Record<string, string> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "X-Content-Type-Options": "nosniff",
  };

  if (options.allowedOrigin && options.allowedOrigin.trim().length > 0) {
    headers["Access-Control-Allow-Origin"] = options.allowedOrigin.trim();
    headers["Access-Control-Allow-Headers"] = "Content-Type,Authorization";
    headers["Access-Control-Allow-Methods"] = "GET,POST,PUT,DELETE,OPTIONS";
  }

  return headers;
}

export function jsonResponse(
  statusCode: number,
  payload: unknown,
  options: ResponseOptions = {}
): ApiGatewayResponse {
  return {
    statusCode,
    headers: buildResponseHeaders(options),
    body: JSON.stringify(payload),
  };
}

export function emptyResponse(
  statusCode: number,
  options: ResponseOptions = {}
): ApiGatewayResponse {
  return {
    statusCode,
    headers: buildResponseHeaders(options),
    body: "",
  };
}

export function errorResponse(
  statusCode: number,
  error: ApiError,
  options: ResponseOptions = {}
): ApiGatewayResponse {
  return jsonResponse(statusCode, { error }, options);
}

export function getHttpMethod(event: ApiGatewayEvent): string {
  const raw = event.requestContext?.http?.method ?? event.httpMethod ?? "";
  return raw.toUpperCase();
}

export function getRequestPath(event: ApiGatewayEvent): string {
  const raw = event.rawPath ?? event.requestContext?.http?.path ?? event.path ?? "/";
  const normalized = raw.length > 1 && raw.endsWith("/") ? raw.slice(0, -1) : raw;
  return normalized || "/";
}

export type ParsedJsonResult =
  | { ok: true; value: unknown }
  | { ok: false; error: ApiError };

export function parseJsonBody(body: string | null | undefined): ParsedJsonResult {
  if (typeof body !== "string" || body.trim().length === 0) {
    return {
      ok: false,
      error: {
        code: "EMPTY_BODY",
        message: "Request body is required and must be valid JSON.",
      },
    };
  }

  try {
    const parsed: unknown = JSON.parse(body);
    return { ok: true, value: parsed };
  } catch {
    return {
      ok: false,
      error: {
        code: "INVALID_JSON",
        message: "Request body contains malformed JSON.",
      },
    };
  }
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
