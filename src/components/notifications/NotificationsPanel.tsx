"use client";

import { Bell, CheckCheck, Trash2 } from "lucide-react";
import { NotificationItem } from "@/components/notifications/NotificationItem";
import { Badge } from "@/components/shared/Badge";
import { Button } from "@/components/shared/Button";
import { Card } from "@/components/shared/Card";
import { EmptyState } from "@/components/shared/EmptyState";
import { useLocalNotifications } from "@/features/notifications/hooks/useLocalNotifications";

export function NotificationsPanel() {
  const { notifications, unreadCount, markAsRead, markAllAsRead, clearAll } =
    useLocalNotifications();

  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle pb-4">
        <div className="flex items-center gap-2.5">
          <Bell className="h-4 w-4 text-primary" aria-hidden="true" />
          <h2 className="text-base font-semibold text-ink">
            Connection Alerts &amp; History
          </h2>
          {unreadCount > 0 ? (
            <Badge variant="primary">{unreadCount} unread</Badge>
          ) : null}
        </div>

        {notifications.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2">
            {unreadCount > 0 ? (
              <Button variant="ghost" size="sm" onClick={markAllAsRead}>
                <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Mark all read
              </Button>
            ) : null}
            <Button variant="ghost" size="sm" onClick={clearAll}>
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Clear
            </Button>
          </div>
        ) : null}
      </div>

      {notifications.length === 0 ? (
        <EmptyState
          className="mt-4 py-6"
          icon={<Bell className="h-5 w-5" aria-hidden="true" />}
          title="No risk-change alerts yet"
          description="Alerts trigger only when a connection escalates or recovers between risk levels. Duplicate unchanged states are suppressed."
        />
      ) : (
        <div className="mt-4 flex flex-col gap-2.5">
          {notifications.slice(0, 8).map((notification) => (
            <NotificationItem
              key={notification.id}
              notification={notification}
              onMarkRead={markAsRead}
            />
          ))}
        </div>
      )}
    </Card>
  );
}
