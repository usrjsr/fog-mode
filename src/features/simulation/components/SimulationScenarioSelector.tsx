import { SlidersHorizontal } from "lucide-react";
import { SIMULATION_PRESETS } from "@/features/simulation/services/railwayNetworkService";
import { cn } from "@/lib/utils/cn";
import type { SimulationParameters } from "@/types/railwayNetwork";

interface SimulationScenarioSelectorProps {
  activePresetId: string | null;
  onSelectPreset: (presetId: string, parameters: SimulationParameters) => void;
}

export function SimulationScenarioSelector({
  activePresetId,
  onSelectPreset,
}: SimulationScenarioSelectorProps) {
  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-center gap-1.5 text-xs font-semibold tracking-wider text-ink-muted uppercase">
        <SlidersHorizontal className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
        Scenario Presets
      </div>
      <div className="flex flex-wrap gap-2">
        {SIMULATION_PRESETS.map((preset) => {
          const isSelected = activePresetId === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => onSelectPreset(preset.id, preset.parameters)}
              aria-pressed={isSelected}
              title={preset.description}
              className={cn(
                "rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors",
                isSelected
                  ? "border-primary bg-blue-50 text-blue-800"
                  : "border-border-subtle bg-surface text-ink-muted hover:border-border-strong hover:text-ink"
              )}
            >
              {preset.name}
            </button>
          );
        })}
      </div>
    </div>
  );
}
