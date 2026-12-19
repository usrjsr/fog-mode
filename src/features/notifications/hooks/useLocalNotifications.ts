"use client";

import { useCallback, useSyncExternalStore } from "react";
import {
  getLocalNotificationsServerSnapshot,
  getLocalNotificationsSnapshot,
  localNotificationStorage,
  subscribeToLocalNotifications,
} from "@/lib/storage/localNotificationStorage";
import type { Journey } from "@/types/journey";

export function useLocalNotifications() {
  const notifications = useSyncExternalStore(
    subscribeToLocalNotifications,
    getLocalNotificationsSnapshot,
    getLocalNotificationsServerSnapshot
  );

  const unreadCount = notifications.filter((item) => !item.read).length;

  const evaluateJourneys = useCallback((journeys: readonly Journey[]) => {
    return localNotificationStorage.evaluateAndRecord(journeys);
  }, []);

  const markAsRead = useCallback((id: string) => {
    localNotificationStorage.markAsRead(id);
  }, []);

  const markAllAsRead = useCallback(() => {
    localNotificationStorage.markAllAsRead();
  }, []);

  const clearAll = useCallback(() => {
    localNotificationStorage.clearAll();
  }, []);

  return {
    notifications,
    unreadCount,
    evaluateJourneys,
    markAsRead,
    markAllAsRead,
    clearAll,
  };
}
