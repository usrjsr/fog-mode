"use client";

import { useCallback, useState, useSyncExternalStore } from "react";
import {
  getLocalReportsServerSnapshot,
  getLocalReportsSnapshot,
  localReportStorage,
  subscribeToLocalReports,
} from "@/lib/storage/localReportStorage";
import { createReportDataClient } from "@/lib/storage/reportRepositoryClient";
import type { ApiResult } from "@/types/api";
import type { DelayReport } from "@/types/report";

const reportClient = createReportDataClient();

export function useLocalReports() {
  const localReports = useSyncExternalStore(
    subscribeToLocalReports,
    getLocalReportsSnapshot,
    getLocalReportsServerSnapshot
  );

  const [awsReports, setAwsReports] = useState<DelayReport[]>([]);
  const [error, setError] = useState<string | null>(null);

  const saveReport = useCallback(
    async (report: DelayReport): Promise<ApiResult<DelayReport>> => {
      setError(null);
      const res = await reportClient.save(report);
      if (!res.ok) {
        setError(res.error.message);
        return res;
      }
      if (reportClient.mode === "aws") {
        setAwsReports((current) => [res.data, ...current]);
      }
      return res;
    },
    []
  );

  const fetchReportsForTrain = useCallback(
    async (trainNumber: string): Promise<ApiResult<DelayReport[]>> => {
      setError(null);
      const res = await reportClient.listByTrain(trainNumber);
      if (!res.ok) {
        setError(res.error.message);
        return res;
      }
      if (reportClient.mode === "aws") {
        setAwsReports(res.data);
      }
      return res;
    },
    []
  );

  const deleteReport = useCallback((id: string) => {
    if (reportClient.mode === "local") {
      localReportStorage.remove(id);
    }
  }, []);

  return {
    mode: reportClient.mode,
    reports: reportClient.mode === "aws" ? awsReports : localReports,
    error,
    saveReport,
    fetchReportsForTrain,
    deleteReport,
  };
}
