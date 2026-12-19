import type { DataSource } from "@/types/risk";

export interface TrainStatus {
  trainNumber: string;
  trainName: string;
  date: string;
  estimatedDelayMinutes: number;
  lastStation: string;
  reportedAt: string;
  source: DataSource;
}

export interface TrainSchedule {
  trainNumber: string;
  trainName: string;
  originStation: string;
  destinationStation: string;
  departureTime: string;
  arrivalTime: string;
  source: DataSource;
}

export interface AlternativeConnectionOption {
  id: string;
  trainNumber: string;
  trainName: string;
  connectingStation: string;
  destinationStation: string;
  departureTime: string;
  arrivalTime: string;
  departureDayOffset: number;
  arrivalDayOffset: number;
  estimatedDelayMinutes: number;
  source: DataSource;
  note: string;
}

export interface TrainDataProvider {
  readonly source: DataSource;
  getTrainStatus(
    trainNumber: string,
    date: string
  ): Promise<TrainStatus | null>;
  getTrainSchedule(trainNumber: string): Promise<TrainSchedule | null>;
  getAlternativeConnections(
    connectingStation: string,
    destinationStation: string
  ): Promise<AlternativeConnectionOption[]>;
}
