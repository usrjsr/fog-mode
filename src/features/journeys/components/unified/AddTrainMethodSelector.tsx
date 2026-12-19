import { PenLine, Search, Ticket } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export type AddTrainMethod = "PNR" | "SEARCH" | "MANUAL";

interface AddTrainMethodSelectorProps {
  selected: AddTrainMethod;
  onSelect: (method: AddTrainMethod) => void;
}

const METHOD_OPTIONS: ReadonlyArray<{
  id: AddTrainMethod;
  title: string;
  description: string;
  icon: typeof Ticket;
}> = [
  {
    id: "PNR",
    title: "Import using PNR",
    description: "Fetch train route from a 10-digit PNR with explicit consent.",
    icon: Ticket,
  },
  {
    id: "SEARCH",
    title: "Search train number or name",
    description: "No PNR needed. Pick your train, date, and route stops.",
    icon: Search,
  },
  {
    id: "MANUAL",
    title: "Enter train details manually",
    description: "Add timings directly or enter a demo train leg offline.",
    icon: PenLine,
  },
] as const;

export function AddTrainMethodSelector({
  selected,
  onSelect,
}: AddTrainMethodSelectorProps) {
  return (
    <div
      role="tablist"
      aria-label="Method to add a train"
      className="grid gap-3 sm:grid-cols-3"
    >
      {METHOD_OPTIONS.map((option) => {
        const Icon = option.icon;
        const isSelected = selected === option.id;

        return (
          <button
            key={option.id}
            type="button"
            role="tab"
            aria-selected={isSelected}
            onClick={() => onSelect(option.id)}
            className={cn(
              "flex flex-col items-start gap-2 rounded-xl border p-4 text-left transition-colors",
              isSelected
                ? "border-primary bg-primary/15 text-ink"
                : "border-border-subtle bg-canvas/65 text-ink-muted hover:border-border-strong hover:text-ink"
            )}
          >
            <span
              className={cn(
                "flex h-9 w-9 items-center justify-center rounded-lg border",
                isSelected
                  ? "border-primary/50 bg-primary/20 text-primary"
                  : "border-border-subtle bg-surface text-ink-muted"
              )}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="text-sm font-semibold text-ink">
              {option.title}
            </span>
            <span className="text-xs leading-5 text-ink-muted">
              {option.description}
            </span>
          </button>
        );
      })}
    </div>
  );
}
