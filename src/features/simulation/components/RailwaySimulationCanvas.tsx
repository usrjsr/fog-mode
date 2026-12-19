"use client";

import { useMemo, useState } from "react";
import { JourneyConnectionTimeline } from "@/components/railway-network/JourneyConnectionTimeline";
import { RailwayNetworkVisualization } from "@/components/railway-network/RailwayNetworkVisualization";
import { BeforeAfterComparison } from "@/features/simulation/components/BeforeAfterComparison";
import { SimulationControls } from "@/features/simulation/components/SimulationControls";
import { SimulationInsightsPanel } from "@/features/simulation/components/SimulationInsightsPanel";
import { SimulationPlaybackControls } from "@/features/simulation/components/SimulationPlaybackControls";
import { SimulationScenarioSelector } from "@/features/simulation/components/SimulationScenarioSelector";
import {
  DEFAULT_SIMULATION_PARAMETERS,
  buildNetworkFromJourney,
  createDemoMultiRouteNetwork,
  runRailwaySimulation,
} from "@/features/simulation/services/railwayNetworkService";
import type { Journey } from "@/types/journey";
import type { SimulationParameters } from "@/types/railwayNetwork";

interface RailwaySimulationCanvasProps {
  journey: Journey | null;
}

export function RailwaySimulationCanvas({
  journey,
}: RailwaySimulationCanvasProps) {
  const baseNetwork = useMemo(
    () =>
      journey
        ? buildNetworkFromJourney(journey)
        : createDemoMultiRouteNetwork(),
    [journey]
  );

  const [parameters, setParameters] = useState<SimulationParameters>(
    DEFAULT_SIMULATION_PARAMETERS
  );
  const [activePresetId, setActivePresetId] = useState<string | null>(
    "normal-winter"
  );
  const [selectedTrainNumber, setSelectedTrainNumber] = useState(
    () => baseNetwork.trains[0]?.trainNumber ?? ""
  );
  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState<1 | 2 | 5>(1);

  const outcome = useMemo(
    () => runRailwaySimulation(baseNetwork, parameters),
    [baseNetwork, parameters]
  );

  function handleSelectPreset(presetId: string, nextParams: SimulationParameters) {
    setActivePresetId(presetId);
    setParameters(nextParams);
  }

  function handleManualParamsChange(nextParams: SimulationParameters) {
    setActivePresetId(null);
    setParameters(nextParams);
  }

  function handleReset() {
    setActivePresetId("normal-winter");
    setParameters(DEFAULT_SIMULATION_PARAMETERS);
  }

  return (
    <div className="flex flex-col gap-6">
      <SimulationScenarioSelector
        activePresetId={activePresetId}
        onSelectPreset={handleSelectPreset}
      />

      <SimulationPlaybackControls
        isPlaying={isPlaying}
        speed={speed}
        onTogglePlay={() => setIsPlaying((prev) => !prev)}
        onSpeedChange={setSpeed}
        onReset={handleReset}
      />

      <RailwayNetworkVisualization
        network={outcome.afterNetwork}
        externalPlaying={isPlaying}
        externalSpeed={speed}
        showPlaybackControls={false}
      />

      <div className="grid items-start gap-6 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <SimulationControls
            trains={baseNetwork.trains}
            connections={baseNetwork.connections}
            parameters={parameters}
            selectedTrainNumber={selectedTrainNumber}
            onSelectTrain={setSelectedTrainNumber}
            onChange={handleManualParamsChange}
          />
        </div>

        <div className="flex flex-col gap-6 lg:col-span-6">
          <BeforeAfterComparison comparison={outcome.comparison} />
          <SimulationInsightsPanel outcome={outcome} />
        </div>
      </div>

      <JourneyConnectionTimeline network={outcome.afterNetwork} />
    </div>
  );
}
