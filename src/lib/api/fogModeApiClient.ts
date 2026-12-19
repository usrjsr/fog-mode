import type {
  ConnectionRisk,
  ConnectionRiskInput,
  JourneyRiskEvaluation,
} from "@/features/risk-engine/types/riskEngine";
import type { ApiError, ApiResult } from "@/types/api";
import type { Journey } from "@/types/journey";
import type { DelayReport } from "@/types/report";

export interface JourneyApiResponse extends Journey {
  riskEvaluation: JourneyRiskEvaluation | null;
}

export interface JourneyListApiResponse {
  items: JourneyApiResponse[];
  count: number;
}

export interface DelayReportListApiResponse {
  trainNumber: string;
  items: DelayReport[];
  count: number;
}

function normalizeBaseUrl(baseUrl: string): string {
  return baseUrl.trim().replace(/\/+$/, "");
}

function isErrorEnvelope(value: unknown): value is { error: ApiError } {
  if (typeof value !== "object" || value === null || !("error" in value)) {
    return false;
  }
  const errorValue = (value as { error: unknown }).error;
  return (
    typeof errorValue === "object" &&
    errorValue !== null &&
    "code" in errorValue &&
    "message" in errorValue &&
    typeof (errorValue as { code: unknown }).code === "string" &&
    typeof (errorValue as { message: unknown }).message === "string"
  );
}

export function createFogModeApiClient(
  baseUrl: string = process.env.NEXT_PUBLIC_API_BASE_URL ?? ""
) {
  const normalizedBase = normalizeBaseUrl(baseUrl);

  async function request<T>(
    path: string,
    init: RequestInit = {}
  ): Promise<ApiResult<T>> {
    if (!normalizedBase) {
      return {
        ok: false,
        error: {
          code: "API_NOT_CONFIGURED",
          message:
            "NEXT_PUBLIC_API_BASE_URL is not configured. Running in local-only mode.",
        },
      };
    }

    try {
      const response = await fetch(`${normalizedBase}${path}`, {
        ...init,
        headers: {
          "Content-Type": "application/json",
          ...(init.headers ?? {}),
        },
      });

      if (response.status === 204) {
        return { ok: true, data: undefined as T };
      }

      const rawText = await response.text();
      let parsed: unknown = null;
      if (rawText.trim().length > 0) {
        try {
          parsed = JSON.parse(rawText);
        } catch {
          return {
            ok: false,
            error: {
              code: "INVALID_RESPONSE",
              message: "The server returned an unreadable JSON response.",
            },
          };
        }
      }

      if (!response.ok) {
        if (isErrorEnvelope(parsed)) {
          return { ok: false, error: parsed.error };
        }
        return {
          ok: false,
          error: {
            code: "HTTP_ERROR",
            message: `Request failed with status ${response.status}.`,
          },
        };
      }

      return { ok: true, data: parsed as T };
    } catch {
      return {
        ok: false,
        error: {
          code: "NETWORK_ERROR",
          message: "Unable to reach the Fog Mode API. Check your connection.",
        },
      };
    }
  }

  return {
    isConfigured: normalizedBase.length > 0,
    listJourneys() {
      return request<JourneyListApiResponse>("/journeys", { method: "GET" });
    },
    getJourney(id: string) {
      return request<JourneyApiResponse>(`/journeys/${encodeURIComponent(id)}`, {
        method: "GET",
      });
    },
    createJourney(payload: Journey) {
      return request<JourneyApiResponse>("/journeys", {
        method: "POST",
        body: JSON.stringify(payload),
      });
    },
    updateJourney(id: string, payload: Journey) {
      return request<JourneyApiResponse>(`/journeys/${encodeURIComponent(id)}`, {
        method: "PUT",
        body: JSON.stringify(payload),
      });
    },
    deleteJourney(id: string) {
      return request<void>(`/journeys/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
    },
    calculateRisk(input: ConnectionRiskInput) {
      return request<ConnectionRisk>("/risk/calculate", {
        method: "POST",
        body: JSON.stringify(input),
      });
    },
    createReport(report: DelayReport) {
      return request<DelayReport>("/reports", {
        method: "POST",
        body: JSON.stringify(report),
      });
    },
    getReportsByTrain(trainNumber: string) {
      return request<DelayReportListApiResponse>(
        `/reports/${encodeURIComponent(trainNumber)}`,
        { method: "GET" }
      );
    },
  };
}
