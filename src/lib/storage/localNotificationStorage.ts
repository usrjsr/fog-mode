import { evaluateRiskTransitions } from "@/features/notifications/services/notificationEngine";
import type { Journey } from "@/types/journey";
import type {
  AppNotification,
  RiskStateSnapshot,
} from "@/types/notification";

const NOTIFICATIONS_KEY = "fog-mode:notifications:v1";
const SNAPSHOT_KEY = "fog-mode:risk-snapshot:v1";
const CHANGE_EVENT = "fog-mode:notifications-updated";
const MAX_STORED_NOTIFICATIONS = 50;
const EMPTY_NOTIFICATIONS: AppNotification[] = [];

let cachedRaw: string | null = null;
let cachedParsed: AppNotification[] = EMPTY_NOTIFICATIONS;

function isValidNotification(value: unknown): value is AppNotification {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const record = value as Record<string, unknown>;
  return (
    typeof record.id === "string" &&
    typeof record.journeyId === "string" &&
    typeof record.journeyName === "string" &&
    typeof record.connectingStation === "string" &&
    typeof record.connectionKey === "string" &&
    typeof record.newRiskLevel === "string" &&
    typeof record.title === "string" &&
    typeof record.message === "string" &&
    typeof record.createdAt === "string" &&
    typeof record.read === "boolean"
  );
}

function readNotifications(): AppNotification[] {
  if (typeof window === "undefined") {
    return EMPTY_NOTIFICATIONS;
  }

  try {
    const raw = window.localStorage.getItem(NOTIFICATIONS_KEY);
    if (raw === cachedRaw) {
      return cachedParsed;
    }

    cachedRaw = raw;
    if (!raw) {
      cachedParsed = EMPTY_NOTIFICATIONS;
      return cachedParsed;
    }

    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      cachedParsed = EMPTY_NOTIFICATIONS;
      return cachedParsed;
    }

    cachedParsed = parsed.filter(isValidNotification);
    return cachedParsed;
  } catch {
    cachedRaw = null;
    cachedParsed = EMPTY_NOTIFICATIONS;
    return cachedParsed;
  }
}

function writeNotifications(items: AppNotification[]): void {
  if (typeof window === "undefined") {
    return;
  }

  const trimmed = items.slice(0, MAX_STORED_NOTIFICATIONS);
  const serialized = JSON.stringify(trimmed);
  window.localStorage.setItem(NOTIFICATIONS_KEY, serialized);
  cachedRaw = serialized;
  cachedParsed = trimmed;
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

function readSnapshot(): RiskStateSnapshot {
  if (typeof window === "undefined") {
    return {};
  }

  try {
    const raw = window.localStorage.getItem(SNAPSHOT_KEY);
    if (!raw) {
      return {};
    }
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
      return {};
    }
    return parsed as RiskStateSnapshot;
  } catch {
    return {};
  }
}

function writeSnapshot(snapshot: RiskStateSnapshot): void {
  if (typeof window === "undefined") {
    return;
  }
  window.localStorage.setItem(SNAPSHOT_KEY, JSON.stringify(snapshot));
}

export const localNotificationStorage = {
  list(): AppNotification[] {
    return readNotifications();
  },

  evaluateAndRecord(journeys: readonly Journey[]): AppNotification[] {
    const previousSnapshot = readSnapshot();
    const { notifications, nextSnapshot } = evaluateRiskTransitions(
      journeys,
      previousSnapshot
    );
    writeSnapshot({ ...previousSnapshot, ...nextSnapshot });

    if (notifications.length > 0) {
      const existing = readNotifications();
      writeNotifications([...notifications, ...existing]);
    }

    return notifications;
  },

  markAsRead(id: string): void {
    const current = readNotifications();
    writeNotifications(
      current.map((item) => (item.id === id ? { ...item, read: true } : item))
    );
  },

  markAllAsRead(): void {
    const current = readNotifications();
    writeNotifications(current.map((item) => ({ ...item, read: true })));
  },

  clearAll(): void {
    writeNotifications([]);
  },
};

export function subscribeToLocalNotifications(
  onStoreChange: () => void
): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }

  const handleStorage = (event: StorageEvent) => {
    if (event.key === NOTIFICATIONS_KEY || event.key === null) {
      cachedRaw = null;
      onStoreChange();
    }
  };

  window.addEventListener(CHANGE_EVENT, onStoreChange);
  window.addEventListener("storage", handleStorage);

  return () => {
    window.removeEventListener(CHANGE_EVENT, onStoreChange);
    window.removeEventListener("storage", handleStorage);
  };
}

export function getLocalNotificationsSnapshot(): AppNotification[] {
  return readNotifications();
}

export function getLocalNotificationsServerSnapshot(): AppNotification[] {
  return EMPTY_NOTIFICATIONS;
}
