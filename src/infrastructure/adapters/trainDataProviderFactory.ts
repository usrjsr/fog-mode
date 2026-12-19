import { DemoTrainDataProvider } from "@/infrastructure/adapters/demoTrainDataProvider";
import { ManualTrainDataProvider } from "@/infrastructure/adapters/manualTrainDataProvider";
import type { TrainDataProvider } from "@/types/train";

export type TrainDataProviderMode = "demo" | "manual";

export function createTrainDataProvider(
  mode: TrainDataProviderMode = "demo"
): TrainDataProvider {
  if (mode === "manual") {
    return new ManualTrainDataProvider();
  }
  return new DemoTrainDataProvider();
}
