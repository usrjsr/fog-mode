import { createFogModeApiClient } from "@/lib/api/fogModeApiClient";
import { resolveStorageMode } from "@/lib/storage/journeyRepositoryClient";
import { localReportStorage } from "@/lib/storage/localReportStorage";
import type { ApiResult } from "@/types/api";
import type { DelayReport } from "@/types/report";

export function createReportDataClient(
  apiBaseUrl: string = process.env.NEXT_PUBLIC_API_BASE_URL ?? ""
) {
  const mode = resolveStorageMode(apiBaseUrl);
  const api = createFogModeApiClient(apiBaseUrl);

  return {
    mode,

    async listByTrain(trainNumber: string): Promise<ApiResult<DelayReport[]>> {
      if (mode === "local") {
        return {
          ok: true,
          data: localReportStorage.listByTrainNumber(trainNumber),
        };
      }
      const res = await api.getReportsByTrain(trainNumber);
      if (!res.ok) {
        return res;
      }
      return { ok: true, data: res.data.items };
    },

    async save(report: DelayReport): Promise<ApiResult<DelayReport>> {
      if (mode === "local") {
        return { ok: true, data: localReportStorage.save(report) };
      }
      return api.createReport(report);
    },
  };
}
