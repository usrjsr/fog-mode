import type { DataSource } from "@/types/risk";

export type JourneySource = "PNR" | "GENERAL_TICKET" | "MANUAL" | "DEMO";

export type LiveRunningStatus =
  | "RUNNING"
  | "NOT_STARTED"
  | "COMPLETED"
  | "CANCELLED"
  | "UNKNOWN";

export interface JourneyLeg {
  id: string;
  trainNumber: string;
  trainName: string;
  departureStation: string;
  arrivalStation: string;
  departureStationCode?: string;
  arrivalStationCode?: string;
  departureTime: string;
  arrivalTime: string;
  estimatedArrivalTime?: string;
  departureDayOffset: number;
  arrivalDayOffset: number;
  estimatedDelayMinutes: number;
  transferBufferMinutes: number;
  journeyDate?: string;
  inputMethod?: JourneySource;
  pnrMasked?: string;
  runningStatus?: LiveRunningStatus;
  lastUpdatedAt?: string;
  source: DataSource;
}

export interface Journey {
  id: string;
  name: string;
  startStation: string;
  destinationStation: string;
  travelDate: string;
  journeySource?: JourneySource;
  pnrMasked?: string;
  lastRefreshedAt?: string;
  legs: JourneyLeg[];
  createdAt: string;
  updatedAt: string;
}

export interface JourneyLegFormValues {
  id: string;
  trainNumber: string;
  trainName: string;
  departureStation: string;
  arrivalStation: string;
  departureTime: string;
  arrivalTime: string;
  arrivesNextDay: boolean;
  estimatedDelayMinutes: string;
  transferBufferMinutes: string;
  source: DataSource;
}

export interface JourneyFormValues {
  name: string;
  startStation: string;
  destinationStation: string;
  travelDate: string;
  legs: JourneyLegFormValues[];
}

export interface JourneyLegValidationErrors {
  trainNumber?: string;
  trainName?: string;
  departureStation?: string;
  arrivalStation?: string;
  departureTime?: string;
  arrivalTime?: string;
  estimatedDelayMinutes?: string;
  transferBufferMinutes?: string;
}

export interface JourneyValidationErrors {
  name?: string;
  startStation?: string;
  destinationStation?: string;
  travelDate?: string;
  legs?: Record<string, JourneyLegValidationErrors>;
  form?: string;
}

export interface JourneyValidationResult {
  isValid: boolean;
  errors: JourneyValidationErrors;
  errorCount: number;
}
