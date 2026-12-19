"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { createJourneyDataClient } from "@/lib/storage/journeyRepositoryClient";
import {
  getLocalJourneysServerSnapshot,
  getLocalJourneysSnapshot,
  invalidateLocalJourneyCache,
  loadDemoJourneysIntoLocalStorage,
  subscribeToLocalJourneys,
} from "@/lib/storage/localJourneyStorage";
import type { ApiResult } from "@/types/api";
import type { Journey } from "@/types/journey";

const dataClient = createJourneyDataClient();

export function useLocalJourneys() {
  const localJourneys = useSyncExternalStore(
    subscribeToLocalJourneys,
    getLocalJourneysSnapshot,
    getLocalJourneysServerSnapshot
  );

  const [awsJourneys, setAwsJourneys] = useState<Journey[]>([]);
  const [loading, setLoading] = useState(dataClient.mode === "aws");
  const [error, setError] = useState<string | null>(null);

  const fetchAwsJourneys = useCallback(async () => {
    if (dataClient.mode !== "aws") {
      return;
    }
    setLoading(true);
    setError(null);
    const res = await dataClient.list();
    setLoading(false);
    if (!res.ok) {
      setError(res.error.message);
      return;
    }
    setAwsJourneys(res.data);
  }, []);

  useEffect(() => {
    if (dataClient.mode !== "aws") {
      return;
    }
    const timer = window.setTimeout(() => {
      void fetchAwsJourneys();
    }, 0);
    return () => {
      window.clearTimeout(timer);
    };
  }, [fetchAwsJourneys]);

  const saveJourney = useCallback(
    async (
      journey: Journey,
      isUpdate: boolean = false
    ): Promise<ApiResult<Journey>> => {
      const res = await dataClient.save(journey, isUpdate);
      if (res.ok && dataClient.mode === "aws") {
        setAwsJourneys((current) => {
          const exists = current.some((item) => item.id === res.data.id);
          return exists
            ? current.map((item) => (item.id === res.data.id ? res.data : item))
            : [res.data, ...current];
        });
      }
      return res;
    },
    []
  );

  const deleteJourney = useCallback(
    async (id: string): Promise<ApiResult<void>> => {
      const res = await dataClient.remove(id);
      if (res.ok && dataClient.mode === "aws") {
        setAwsJourneys((current) => current.filter((item) => item.id !== id));
      }
      return res;
    },
    []
  );

  const loadDemoJourneys = useCallback(() => {
    if (dataClient.mode === "local") {
      loadDemoJourneysIntoLocalStorage();
    }
  }, []);

  const refreshJourneys = useCallback(() => {
    if (dataClient.mode === "aws") {
      void fetchAwsJourneys();
      return;
    }
    invalidateLocalJourneyCache();
    window.dispatchEvent(new Event("fog-mode:journeys-updated"));
  }, [fetchAwsJourneys]);

  return {
    mode: dataClient.mode,
    journeys: dataClient.mode === "aws" ? awsJourneys : localJourneys,
    loading,
    error,
    saveJourney,
    deleteJourney,
    loadDemoJourneys,
    refreshJourneys,
  };
}
