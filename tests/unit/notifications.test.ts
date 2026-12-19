import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { evaluateRiskTransitions } from "@/features/notifications/services/notificationEngine";
import {
  createScheduledJourneyCheckHandler,
  createSnsNotificationPublisher,
} from "@/infrastructure/aws/notifications/scheduledCheckHandler";
import type { Journey } from "@/types/journey";
import type { AppNotification, RiskStateSnapshot } from "@/types/notification";

function makeJourney(delayMinutes: number): Journey {
  return {
    id: "j-notify-1",
    name: "Patna to Delhi",
    startStation: "Patna Junction",
    destinationStation: "New Delhi",
    travelDate: "2026-12-25",
    createdAt: "2026-12-19T10:00:00.000Z",
    updatedAt: "2026-12-19T10:00:00.000Z",
    legs: [
      {
        id: "leg-1",
        trainNumber: "12345",
        trainName: "Demo Express",
        departureStation: "Patna Junction",
        arrivalStation: "Prayagraj Junction",
        departureTime: "04:10",
        arrivalTime: "10:30",
        departureDayOffset: 0,
        arrivalDayOffset: 0,
        estimatedDelayMinutes: delayMinutes,
        transferBufferMinutes: 10,
        source: "DEMO",
      },
      {
        id: "leg-2",
        trainNumber: "54321",
        trainName: "Demo Express",
        departureStation: "Prayagraj Junction",
        arrivalStation: "New Delhi",
        departureTime: "11:00",
        arrivalTime: "18:45",
        departureDayOffset: 0,
        arrivalDayOffset: 0,
        estimatedDelayMinutes: 0,
        transferBufferMinutes: 0,
        source: "DEMO",
      },
    ],
  };
}

describe("notifications and EventBridge scheduled check", () => {
  it("emits escalation alerts only on risk change and suppresses duplicates", () => {
    const initial = evaluateRiskTransitions([makeJourney(0)], {}, "2026-12-19T10:00:00.000Z");
    assert.equal(initial.notifications.length, 0);

    const escalated = evaluateRiskTransitions(
      [makeJourney(15)],
      initial.nextSnapshot,
      "2026-12-19T10:15:00.000Z"
    );
    assert.equal(escalated.notifications.length, 1);
    assert.equal(escalated.notifications[0].eventType, "RISK_ESCALATION");
    assert.equal(escalated.notifications[0].previousRiskLevel, "SAFE");
    assert.equal(escalated.notifications[0].newRiskLevel, "HIGH");

    const unchanged = evaluateRiskTransitions(
      [makeJourney(15)],
      escalated.nextSnapshot,
      "2026-12-19T10:30:00.000Z"
    );
    assert.equal(unchanged.notifications.length, 0);

    const critical = evaluateRiskTransitions(
      [makeJourney(25)],
      unchanged.nextSnapshot,
      "2026-12-19T10:45:00.000Z"
    );
    assert.equal(critical.notifications.length, 1);
    assert.equal(critical.notifications[0].severity, "CRITICAL");
    assert.equal(critical.notifications[0].newRiskLevel, "CRITICAL");

    const recovered = evaluateRiskTransitions(
      [makeJourney(0)],
      critical.nextSnapshot,
      "2026-12-19T11:00:00.000Z"
    );
    assert.equal(recovered.notifications.length, 1);
    assert.equal(recovered.notifications[0].eventType, "RISK_RECOVERY");
    assert.equal(recovered.notifications[0].newRiskLevel, "SAFE");
  });

  it("publishes SNS notifications from EventBridge scheduled check without duplicates", async () => {
    let savedSnapshot: RiskStateSnapshot = {};
    let currentJourney = makeJourney(0);
    const published: Array<{ topicArn: string; subject: string; message: string }> = [];

    const snsPublisher = createSnsNotificationPublisher(
      {
        async publishMessage(input) {
          published.push(input);
        },
      },
      "arn:aws:sns:ap-south-1:123456789012:fog-mode-alerts"
    );

    const handler = createScheduledJourneyCheckHandler({
      journeyRepository: {
        async list() {
          return [currentJourney];
        },
        async getById() {
          return currentJourney;
        },
        async save(journey) {
          currentJourney = journey;
          return journey;
        },
        async remove() {},
      },
      snapshotStore: {
        async load() {
          return savedSnapshot;
        },
        async save(snapshot) {
          savedSnapshot = snapshot;
        },
      },
      notificationPublisher: snsPublisher,
    });

    const run1 = await handler({ time: "2026-12-19T10:00:00.000Z" });
    assert.equal(run1.notificationsEmitted, 0);
    assert.equal(published.length, 0);

    currentJourney = makeJourney(25);
    const run2 = await handler({ time: "2026-12-19T10:15:00.000Z" });
    assert.equal(run2.notificationsEmitted, 1);
    assert.equal(published.length, 1);
    const payload = JSON.parse(published[0].message) as AppNotification;
    assert.equal(payload.newRiskLevel, "CRITICAL");

    const run3 = await handler({ time: "2026-12-19T10:30:00.000Z" });
    assert.equal(run3.notificationsEmitted, 0);
    assert.equal(published.length, 1);
  });
});
