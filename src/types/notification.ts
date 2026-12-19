import type { RiskLevel } from "@/types/risk";

export type NotificationSeverity = "INFO" | "WARNING" | "CRITICAL";

export type NotificationEventType =
  | "RISK_ESCALATION"
  | "RISK_RECOVERY"
  | "JOURNEY_STATUS_UPDATE";

export interface AppNotification {
  id: string;
  journeyId: string;
  journeyName: string;
  connectingStation: string;
  connectionKey: string;
  previousRiskLevel: RiskLevel | null;
  newRiskLevel: RiskLevel;
  remainingMarginMinutes: number;
  severity: NotificationSeverity;
  eventType: NotificationEventType;
  title: string;
  message: string;
  createdAt: string;
  read: boolean;
}

export type RiskStateSnapshot = Record<string, RiskLevel>;

export interface RiskTransitionEvaluation {
  notifications: AppNotification[];
  nextSnapshot: RiskStateSnapshot;
}
