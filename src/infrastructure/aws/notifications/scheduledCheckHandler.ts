import { evaluateRiskTransitions } from "@/features/notifications/services/notificationEngine";
import type { AsyncJourneyRepository } from "@/infrastructure/aws/dynamodb/types";
import type {
  EventBridgeScheduledEvent,
  NotificationPublisher,
  RiskSnapshotStore,
  ScheduledCheckResult,
} from "@/infrastructure/aws/notifications/types";

export interface ScheduledCheckDependencies {
  journeyRepository: AsyncJourneyRepository;
  snapshotStore: RiskSnapshotStore;
  notificationPublisher: NotificationPublisher;
}

export function createScheduledJourneyCheckHandler(
  deps: ScheduledCheckDependencies
) {
  return async function handleScheduledEvent(
    event: EventBridgeScheduledEvent = {}
  ): Promise<ScheduledCheckResult> {
    const journeys = await deps.journeyRepository.list();
    const previousSnapshot = await deps.snapshotStore.load();
    const evaluatedAt = event.time ?? new Date().toISOString();

    const { notifications, nextSnapshot } = evaluateRiskTransitions(
      journeys,
      previousSnapshot,
      evaluatedAt
    );

    await deps.snapshotStore.save(nextSnapshot);

    const escalations = notifications.filter(
      (item) => item.eventType === "RISK_ESCALATION"
    );

    for (const notification of escalations) {
      await deps.notificationPublisher.publish(notification);
    }

    return {
      checkedJourneys: journeys.length,
      notificationsEmitted: escalations.length,
      notifications: escalations,
    };
  };
}

export interface SnsClientLike {
  publishMessage(input: {
    topicArn: string;
    subject: string;
    message: string;
  }): Promise<void>;
}

export function createSnsNotificationPublisher(
  client: SnsClientLike,
  topicArn: string
): NotificationPublisher {
  return {
    async publish(notification) {
      await client.publishMessage({
        topicArn,
        subject: notification.title.slice(0, 100),
        message: JSON.stringify({
          journeyId: notification.journeyId,
          journeyName: notification.journeyName,
          connectingStation: notification.connectingStation,
          previousRiskLevel: notification.previousRiskLevel,
          newRiskLevel: notification.newRiskLevel,
          remainingMarginMinutes: notification.remainingMarginMinutes,
          message: notification.message,
          createdAt: notification.createdAt,
        }),
      });
    },
  };
}
