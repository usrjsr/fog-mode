import type { AppNotification, RiskStateSnapshot } from "@/types/notification";

export interface NotificationPublisher {
  publish(notification: AppNotification): Promise<void>;
}

export interface RiskSnapshotStore {
  load(): Promise<RiskStateSnapshot>;
  save(snapshot: RiskStateSnapshot): Promise<void>;
}

export interface EventBridgeScheduledEvent {
  id?: string;
  source?: string;
  time?: string;
  "detail-type"?: string;
}

export interface ScheduledCheckResult {
  checkedJourneys: number;
  notificationsEmitted: number;
  notifications: AppNotification[];
}
