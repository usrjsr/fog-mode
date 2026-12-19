import { createFogModeApiClient } from "@/lib/api/fogModeApiClient";
import { localJourneyStorage } from "@/lib/storage/localJourneyStorage";
import type { ApiResult } from "@/types/api";
import type { Journey } from "@/types/journey";

export type StorageMode = "local" | "aws";

export function resolveStorageMode(
  apiBaseUrl: string = process.env.NEXT_PUBLIC_API_BASE_URL ?? ""
): StorageMode {
  return apiBaseUrl.trim().length > 0 ? "aws" : "local";
}

export function createJourneyDataClient(
  apiBaseUrl: string = process.env.NEXT_PUBLIC_API_BASE_URL ?? ""
) {
  const mode = resolveStorageMode(apiBaseUrl);
  const api = createFogModeApiClient(apiBaseUrl);

  return {
    mode,

    async list(): Promise<ApiResult<Journey[]>> {
      if (mode === "local") {
        return { ok: true, data: localJourneyStorage.list() };
      }
      const res = await api.listJourneys();
      if (!res.ok) {
        return res;
      }
      return { ok: true, data: res.data.items };
    },

    async save(
      journey: Journey,
      isUpdate: boolean = false
    ): Promise<ApiResult<Journey>> {
      if (mode === "local") {
        return { ok: true, data: localJourneyStorage.save(journey) };
      }
      return isUpdate
        ? api.updateJourney(journey.id, journey)
        : api.createJourney(journey);
    },

    async remove(id: string): Promise<ApiResult<void>> {
      if (mode === "local") {
        localJourneyStorage.remove(id);
        return { ok: true, data: undefined };
      }
      return api.deleteJourney(id);
    },
  };
}
