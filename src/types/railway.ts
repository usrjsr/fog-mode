import type { LiveRunningStatus } from "@/types/journey";
import type { DataSource } from "@/types/risk";

export interface TrainSearchResult {
  trainNumber: string;
  trainName: string;
}

export interface StationSearchResult {
  code: string;
  name: string;
}

export interface RouteTrainOption {
  trainNumber: string;
  trainName: string;
  fromStationCode: string;
  fromStationName: string;
  toStationCode: string;
  toStationName: string;
  departureTime: string;
  arrivalTime: string;
  daySpan: number;
  durationLabel: string;
  distanceKm: number;
  runsOnDate: boolean;
  platform: string;
  source: DataSource;
}

export interface ScheduleOptions {
  stopFrom?: string;
  stopTo?: string;
}

export interface NormalizedScheduleStop {
  code: string;
  name: string;
  arrivalTime: string;
  departureTime: string;
  haltMinutes: number;
  distanceKm: number;
  day: number;
  platform: string;
}

export interface NormalizedTrainSchedule {
  trainNumber: string;
  trainName: string;
  fromStationCode: string;
  toStationCode: string;
  runningDays: string;
  stops: NormalizedScheduleStop[];
  source: DataSource;
}

export interface NormalizedLiveStop {
  stationCode: string;
  stationName?: string;
  scheduledArrivalTime: string;
  scheduledDepartureTime: string;
  actualArrivalTime: string;
  actualDepartureTime: string;
  delayInArrivalMinutes: number;
  delayInDepartureMinutes: number;
  departed: boolean;
  platform: string;
  distanceKm: number | null;
  isEstimated: boolean;
  updatedAt?: string;
}

export interface NormalizedLiveStatus {
  trainNumber: string;
  trainName: string;
  startDate: string;
  runningStatus: LiveRunningStatus;
  currentStationCode: string | null;
  currentStationName: string | null;
  delayMinutes: number;
  departed: boolean;
  departedCurrentStation: boolean;
  sourceStationCode: string;
  destinationStationCode: string;
  nextStopStationCode: string | null;
  lastUpdatedLabel: string;
  lastUpdatedIso: string | null;
  providerLabel: string;
  stops: NormalizedLiveStop[];
  source: DataSource;
}

export interface NormalizedPnr {
  trainNumber: string;
  trainName: string;
  journeyDate: string;
  boardingStationCode: string;
  boardingStationName: string;
  destinationStationCode: string;
  destinationStationName: string;
  scheduledDepartureTime?: string;
  scheduledArrivalTime?: string;
  chartStatus?: string;
  bookingStatusSummary?: string;
  source: DataSource;
}

export type ProviderErrorCode =
  | "INVALID_INPUT"
  | "NOT_FOUND"
  | "RATE_LIMITED"
  | "NETWORK_ERROR"
  | "INVALID_RESPONSE"
  | "UNAVAILABLE";

export interface ProviderError {
  code: ProviderErrorCode;
  message: string;
}

export type ProviderResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: ProviderError };

export interface RailwayDataProvider {
  searchTrains(query: string): Promise<ProviderResult<TrainSearchResult[]>>;
  searchStations(query: string): Promise<ProviderResult<StationSearchResult[]>>;
  resolveStationNames(
    stationCodes: string[]
  ): Promise<ProviderResult<Record<string, string>>>;
  getPnrDetails(pnr: string): Promise<ProviderResult<NormalizedPnr>>;
  getTrainSchedule(
    trainNumber: string,
    options?: ScheduleOptions
  ): Promise<ProviderResult<NormalizedTrainSchedule>>;
  getLiveTrainStatus(
    trainNumber: string,
    date: string
  ): Promise<ProviderResult<NormalizedLiveStatus>>;
  searchRouteTrains(
    fromCode: string,
    toCode: string,
    date: string
  ): Promise<ProviderResult<RouteTrainOption[]>>;
}
