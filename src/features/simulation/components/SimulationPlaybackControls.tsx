import { Pause, Play, RotateCcw } from "lucide-react";
import { Button } from "@/components/shared/Button";
import { cn } from "@/lib/utils/cn";

interface SimulationPlaybackControlsProps {
  isPlaying: boolean;
  speed: 1 | 2 | 5;
  onTogglePlay: () => void;
  onSpeedChange: (speed: 1 | 2 | 5) => void;
  onReset: () => void;
}

export function SimulationPlaybackControls({
  isPlaying,
  speed,
  onTogglePlay,
  onSpeedChange,
  onReset,
}: SimulationPlaybackControlsProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border-subtle bg-surface px-4 py-3">
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="secondary" size="sm" onClick={onTogglePlay}>
          {isPlaying ? (
            <>
              <Pause className="h-3.5 w-3.5" aria-hidden="true" />
              Pause Animation
            </>
          ) : (
            <>
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              Play Animation
            </>
          )}
        </Button>
        <Button variant="ghost" size="sm" onClick={onReset}>
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Reset Simulation
        </Button>
      </div>

      <div className="flex items-center gap-1.5">
        <span className="mr-1 text-xs font-medium text-ink-muted">Speed:</span>
        {([1, 2, 5] as const).map((spd) => (
          <button
            key={spd}
            type="button"
            onClick={() => onSpeedChange(spd)}
            className={cn(
              "h-8 rounded-md border px-2.5 font-mono text-xs font-semibold transition-colors",
              speed === spd
                ? "border-primary bg-blue-50 text-blue-800"
                : "border-border-subtle bg-surface text-ink-muted hover:text-ink"
            )}
          >
            {spd}x
          </button>
        ))}
      </div>
    </div>
  );
}
