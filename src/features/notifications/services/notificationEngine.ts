import { RISK_LEVEL_PRIORITY } from "@/features/risk-engine/config/thresholds";
import { evaluateJourneyConnections } from "@/features/risk-engine/services/connectionRiskEngine";
import type { Journey } from "@/types/journey";
import type {
  AppNotification,
  NotificationSeverity,
  RiskStateSnapshot,
  RiskTransitionEvaluation,
} from "@/types/notification";
import type { RiskLevel } from "@/types/risk";

export function buildConnectionKey(
  journeyId: string,
  fromLegId: string,
  toLegId: string
): string {
  return `${journeyId}:${fromLegId}:${toLegId}`;
}

function resolveSeverity(level: RiskLevel): NotificationSeverity {
  if (level === "CRITICAL") {
    return "CRITICAL";
  }
  if (level === "HIGH" || level === "MODERATE") {
    return "WARNING";
  }
  return "INFO";
}

function createNotificationId(connectionKey: string, level: RiskLevel): string {
  const randomSuffix =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID().slice(0, 8)
      : Date.now().toString(36);
  return `notif-${level.toLowerCase()}-${connectionKey.length}-${randomSuffix}`;
}

export function evaluateRiskTransitions(
  journeys: readonly Journey[],
  previousSnapshot: RiskStateSnapshot,
  nowIso: string = new Date().toISOString()
): RiskTransitionEvaluation {
  const notifications: AppNotification[] = [];
  const nextSnapshot: RiskStateSnapshot = {};

  for (const journey of journeys) {
    const evaluation = evaluateJourneyConnections(journey);
    if (!evaluation.ok) {
      continue;
    }

    for (const connection of evaluation.data.connections) {
      const connectionKey = buildConnectionKey(
        journey.id,
        connection.fromLegId,
        connection.toLegId
      );
      const currentLevel = connection.risk.riskLevel;
      const previousLevel = previousSnapshot[connectionKey] ?? null;

      nextSnapshot[connectionKey] = currentLevel;

      if (previousLevel === currentLevel) {
        continue;
      }

      const previousPriority =
        previousLevel !== null ? RISK_LEVEL_PRIORITY[previousLevel] : 0;
      const currentPriority = RISK_LEVEL_PRIORITY[currentLevel];

      if (previousLevel === null && currentLevel === "SAFE") {
        continue;
      }

      if (currentPriority > previousPriority) {
        const prefix =
          currentLevel === "CRITICAL"
            ? "Critical connection alert"
            : `${currentLevel === "HIGH" ? "High risk" : "Moderate risk"} warning`;

        notifications.push({
          id: createNotificationId(connectionKey, currentLevel),
          journeyId: journey.id,
          journeyName: journey.name,
          connectingStation: connection.connectingStation,
          connectionKey,
          previousRiskLevel: previousLevel,
          newRiskLevel: currentLevel,
          remainingMarginMinutes: connection.risk.remainingMarginMinutes,
          severity: resolveSeverity(currentLevel),
          eventType: "RISK_ESCALATION",
          title: `${prefix}: ${connection.connectingStation}`,
          message: previousLevel
            ? `${journey.name} shifted from ${previousLevel} to ${currentLevel} (${connection.risk.remainingMarginMinutes} min margin).`
            : `${journey.name} is currently ${currentLevel} (${connection.risk.remainingMarginMinutes} min margin).`,
          createdAt: nowIso,
          read: false,
        });
      } else if (previousLevel !== null && currentPriority < previousPriority) {
        notifications.push({
          id: createNotificationId(connectionKey, currentLevel),
          journeyId: journey.id,
          journeyName: journey.name,
          connectingStation: connection.connectingStation,
          connectionKey,
          previousRiskLevel: previousLevel,
          newRiskLevel: currentLevel,
          remainingMarginMinutes: connection.risk.remainingMarginMinutes,
          severity: "INFO",
          eventType: "RISK_RECOVERY",
          title: `Connection improved: ${connection.connectingStation}`,
          message: `${journey.name} moved from ${previousLevel} to ${currentLevel} (${connection.risk.remainingMarginMinutes} min margin).`,
          createdAt: nowIso,
          read: false,
        });
      }
    }
  }

  return { notifications, nextSnapshot };
}
