import { CloudFog } from "lucide-react";
import { Card } from "@/components/shared/Card";
import { Input } from "@/components/shared/Input";
import { Select, type SelectOption } from "@/components/shared/Select";
import {
  FOG_DELAY_PENALTY_MINUTES,
  FOG_LABELS,
} from "@/features/simulation/services/railwayNetworkService";
import { cn } from "@/lib/utils/cn";
import type {
  FogIntensity,
  RailwayConnectionLink,
  SimulationParameters,
  TrainLivePosition,
} from "@/types/railwayNetwork";

interface SimulationControlsProps {
  trains: readonly TrainLivePosition[];
  connections: readonly RailwayConnectionLink[];
  parameters: SimulationParameters;
  selectedTrainNumber: string;
  onSelectTrain: (trainNumber: string) => void;
  onChange: (next: SimulationParameters) => void;
}

const FOG_LEVELS: readonly FogIntensity[] = [
  "CLEAR",
  "LIGHT",
  "MODERATE",
  "DENSE",
  "EXTREME",
] as const;

export function SimulationControls({
  trains,
  connections,
  parameters,
  selectedTrainNumber,
  onSelectTrain,
  onChange,
}: SimulationControlsProps) {
  const trainOptions: SelectOption[] = trains.map((train) => ({
    value: train.trainNumber,
    label: `Train ${train.trainNumber} · ${train.trainName}`,
  }));

  const currentTrainDelay = parameters.trainDelays[selectedTrainNumber] ?? 0;

  return (
    <Card className="flex flex-col gap-5">
      <div className="border-b border-border-subtle pb-3">
        <h2 className="text-base font-bold text-ink">Disruption Controls</h2>
        <p className="text-xs text-ink-muted">
          Adjust fog intensity, train-specific delays, and transfer buffer to
          observe downstream risk propagation.
        </p>
      </div>

      <div className="flex flex-col gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wide text-ink-muted uppercase">
          <CloudFog className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
          Fog Intensity
        </span>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          {FOG_LEVELS.map((level) => {
            const isSelected = parameters.fogIntensity === level;
            return (
              <button
                key={level}
                type="button"
                onClick={() => onChange({ ...parameters, fogIntensity: level })}
                aria-pressed={isSelected}
                className={cn(
                  "rounded-lg border px-2.5 py-2 text-center text-xs font-medium transition-colors",
                  isSelected
                    ? "border-primary bg-blue-50 text-blue-800"
                    : "border-border-subtle bg-slate-50 text-ink-muted hover:text-ink"
                )}
              >
                <span className="block font-semibold">{FOG_LABELS[level]}</span>
                <span className="block font-mono text-[10px]">
                  +{FOG_DELAY_PENALTY_MINUTES[level]}m
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Select
          id="sim-train-select"
          label="Target Train"
          options={trainOptions}
          value={selectedTrainNumber}
          onChange={(event) => onSelectTrain(event.target.value)}
        />

        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <label
              htmlFor="sim-train-delay"
              className="text-xs font-semibold tracking-wide text-ink-muted uppercase"
            >
              Train Delay Override
            </label>
            <span className="font-mono text-xs font-bold text-amber-700">
              +{currentTrainDelay} min
            </span>
          </div>
          <input
            id="sim-train-delay"
            type="range"
            min={0}
            max={90}
            step={1}
            value={currentTrainDelay}
            onChange={(event) =>
              onChange({
                ...parameters,
                trainDelays: {
                  ...parameters.trainDelays,
                  [selectedTrainNumber]: Number(event.target.value),
                },
              })
            }
            className="mt-2 h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-primary"
          />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <Input
          id="sim-buffer"
          label="Transfer Buffer (min)"
          type="number"
          min={0}
          max={120}
          value={parameters.transferBufferMinutes}
          onChange={(event) => {
            const val = Number(event.target.value);
            onChange({
              ...parameters,
              transferBufferMinutes: Number.isFinite(val) && val >= 0 ? val : 0,
            });
          }}
        />
        <Input
          id="sim-stoppage"
          label="Stoppage Duration (min)"
          type="number"
          min={0}
          max={120}
          value={parameters.stoppageMinutes}
          onChange={(event) => {
            const val = Number(event.target.value);
            onChange({
              ...parameters,
              stoppageMinutes: Number.isFinite(val) && val >= 0 ? val : 0,
            });
          }}
        />
        <Input
          id="sim-unexpected"
          label="Unexpected Delay (min)"
          type="number"
          min={0}
          max={120}
          value={parameters.unexpectedDelayMinutes}
          onChange={(event) => {
            const val = Number(event.target.value);
            onChange({
              ...parameters,
              unexpectedDelayMinutes: Number.isFinite(val) && val >= 0 ? val : 0,
            });
          }}
        />
      </div>

      <div className="flex flex-wrap items-center gap-5 border-t border-border-subtle pt-3 text-xs text-ink">
        <label className="inline-flex cursor-pointer items-center gap-2">
          <input
            type="checkbox"
            checked={parameters.routeDisrupted}
            onChange={(event) =>
              onChange({ ...parameters, routeDisrupted: event.target.checked })
            }
            className="h-4 w-4 rounded border-border-strong accent-primary"
          />
          <span>Simulate route disruption (+15m)</span>
        </label>

        {connections[0] ? (
          <label className="inline-flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={parameters.cancelledConnectionIds.includes(
                connections[0].id
              )}
              onChange={(event) => {
                const connId = connections[0].id;
                const nextIds = event.target.checked
                  ? [...parameters.cancelledConnectionIds, connId]
                  : parameters.cancelledConnectionIds.filter(
                      (id) => id !== connId
                    );
                onChange({ ...parameters, cancelledConnectionIds: nextIds });
              }}
              className="h-4 w-4 rounded border-border-strong accent-risk-critical"
            />
            <span>Simulate connection cancellation</span>
          </label>
        ) : null}
      </div>
    </Card>
  );
}
