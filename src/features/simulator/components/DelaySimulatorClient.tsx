"use client";

import { useMemo } from "react";
import { useSearchParams } from "next/navigation";
import { useLocalJourneys } from "@/features/journeys/hooks/useLocalJourneys";
import { RailwaySimulationCanvas } from "@/features/simulation/components/RailwaySimulationCanvas";

export function DelaySimulatorClient() {
  const searchParams = useSearchParams();
  const journeyId = searchParams.get("journey");
  const { journeys } = useLocalJourneys();

  const savedJourney = useMemo(
    () =>
      journeyId ? (journeys.find((item) => item.id === journeyId) ?? null) : null,
    [journeyId, journeys]
  );

  return (
    <RailwaySimulationCanvas
      key={savedJourney ? savedJourney.id : "demo-multi-route"}
      journey={savedJourney}
    />
  );
}
