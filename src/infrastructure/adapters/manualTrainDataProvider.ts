import type {
  AlternativeConnectionOption,
  TrainDataProvider,
  TrainSchedule,
  TrainStatus,
} from "@/types/train";

export class ManualTrainDataProvider implements TrainDataProvider {
  readonly source = "MANUAL" as const;

  async getTrainStatus(
    _trainNumber: string,
    _date: string
  ): Promise<TrainStatus | null> {
    void _trainNumber;
    void _date;
    return null;
  }

  async getTrainSchedule(_trainNumber: string): Promise<TrainSchedule | null> {
    void _trainNumber;
    return null;
  }

  async getAlternativeConnections(
    _connectingStation: string,
    _destinationStation: string
  ): Promise<AlternativeConnectionOption[]> {
    void _connectingStation;
    void _destinationStation;
    return [];
  }
}
