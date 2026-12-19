import type { ConnectionRisk } from "@/features/risk-engine/types/riskEngine";
import type { DataSource, RiskLevel } from "@/types/risk";

export type StationNodeStatus =
  | "PASSED"
  | "CURRENT"
  | "UPCOMING"
  | "INTERCHANGE"
  | "UNKNOWN";

export type TrainPositionStatus =
  | "ON_TIME"
  | "DELAYED"
  | "RUNNING"
  | "HALTED"
  | "POSITION_UNAVAILABLE";

export type PositionConfidence = "HIGH" | "MEDIUM" | "LOW" | "UNAVAILABLE";

export interface RailwayStation {
  stationCode: string;
  stationName: string;
  sequence: number;
  x: number;
  y: number;
  isInterchange?: boolean;
  scheduledArrival?: string;
  scheduledDeparture?: string;
  actualArrival?: string;
  actualDeparture?: string;
  status: StationNodeStatus;
}

export interface TrainLivePosition {
  trainNumber: string;
  trainName: string;
  routeId: string;
  currentStation: string | null;
  currentStationCode: string | null;
  nextStation: string | null;
  nextStationCode: string | null;
  delayMinutes: number;
  scheduledArrival: string;
  estimatedArrival: string | null;
  scheduledDeparture: string;
  status: TrainPositionStatus;
  lastUpdatedAt: string | null;
  dataSource: DataSource;
  positionConfidence: PositionConfidence;
  progressRatio: number | null;
}

export interface RailwayConnectionLink {
  id: string;
  fromRouteId: string;
  toRouteId: string;
  fromTrainNumber: string;
  toTrainNumber: string;
  connectingStation: string;
  connectingStationCode: string;
  previousScheduledArrival: string;
  previousEstimatedArrival: string | null;
  nextScheduledDeparture: string;
  transferBufferMinutes: number;
  risk: ConnectionRisk | null;
  cancelled?: boolean;
}

export interface RailwayRoute {
  routeId: string;
  routeName: string;
  color: string;
  durationLabel: string;
  isPrimaryJourneyRoute: boolean;
  isRecommendedAlternative?: boolean;
  dataSource: DataSource;
  stations: RailwayStation[];
  trainNumber: string;
  trainName: string;
  delayMinutes: number;
}

export interface RailwayNetworkModel {
  title: string;
  subtitle: string;
  dataSource: DataSource;
  routes: RailwayRoute[];
  trains: TrainLivePosition[];
  connections: RailwayConnectionLink[];
  overallRiskLevel: RiskLevel | null;
}

export type FogIntensity =
  | "CLEAR"
  | "LIGHT"
  | "MODERATE"
  | "DENSE"
  | "EXTREME";

export interface SimulationParameters {
  fogIntensity: FogIntensity;
  trainDelays: Record<string, number>;
  transferBufferMinutes: number;
  stoppageMinutes: number;
  unexpectedDelayMinutes: number;
  routeDisrupted: boolean;
  cancelledConnectionIds: string[];
}

export interface SimulationScenarioPreset {
  id: string;
  name: string;
  description: string;
  parameters: SimulationParameters;
}

export interface BeforeAfterSummary {
  originalMarginMinutes: number | null;
  simulatedMarginMinutes: number | null;
  originalRisk: RiskLevel | null;
  simulatedRisk: RiskLevel | null;
  destinationArrivalDeltaMinutes: number;
  originalDestinationArrival: string;
  simulatedDestinationArrival: string;
}

export interface SimulationOutcome {
  beforeNetwork: RailwayNetworkModel;
  afterNetwork: RailwayNetworkModel;
  comparison: BeforeAfterSummary;
  affectedTrainsCount: number;
  riskyConnectionsCount: number;
  missedConnectionsCount: number;
  totalEstimatedDelayMinutes: number;
  mostCriticalConnection: RailwayConnectionLink | null;
  explanation: string;
}
