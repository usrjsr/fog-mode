import Link from "next/link";
import { AlertTriangle, Check, Info, OctagonAlert } from "lucide-react";
import { formatLastUpdated } from "@/features/journeys/services/journeySummary";
import { cn } from "@/lib/utils/cn";
import type {
  AppNotification,
  NotificationSeverity,
} from "@/types/notification";

interface NotificationItemProps {
  notification: AppNotification;
  onMarkRead: (id: string) => void;
}

const SEVERITY_STYLES: Record<NotificationSeverity, string> = {
  INFO: "border-primary/30 bg-primary/8",
  WARNING: "border-risk-high/35 bg-risk-high/10",
  CRITICAL: "border-risk-critical/45 bg-risk-critical/12",
};

const SEVERITY_ICON = {
  INFO: Info,
  WARNING: AlertTriangle,
  CRITICAL: OctagonAlert,
} as const;

const SEVERITY_ICON_COLOR: Record<NotificationSeverity, string> = {
  INFO: "text-blue-300",
  WARNING: "text-orange-700",
  CRITICAL: "text-red-700",
};

export function NotificationItem({
  notification,
  onMarkRead,
}: NotificationItemProps) {
  const Icon = SEVERITY_ICON[notification.severity];

  return (
    <div
      className={cn(
        "flex items-start justify-between gap-3 rounded-lg border p-3.5 transition-opacity",
        SEVERITY_STYLES[notification.severity],
        notification.read ? "opacity-65" : "opacity-100"
      )}
    >
      <div className="flex min-w-0 items-start gap-2.5">
        <Icon
          className={cn(
            "mt-0.5 h-4 w-4 shrink-0",
            SEVERITY_ICON_COLOR[notification.severity]
          )}
          aria-hidden="true"
        />
        <div className="min-w-0">
          <p className="text-xs font-semibold text-ink">{notification.title}</p>
          <p className="mt-0.5 text-xs leading-5 text-ink-muted">
            {notification.message}
          </p>
          <div className="mt-1.5 flex flex-wrap items-center gap-3 text-[11px] text-ink-muted">
            <span className="font-mono">
              {formatLastUpdated(notification.createdAt)}
            </span>
            <Link
              href={`/journeys/${notification.journeyId}`}
              className="font-medium text-primary hover:underline"
            >
              View journey
            </Link>
          </div>
        </div>
      </div>

      {!notification.read ? (
        <button
          type="button"
          onClick={() => onMarkRead(notification.id)}
          aria-label="Mark notification as read"
          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-border-subtle bg-surface/70 text-ink-muted transition-colors hover:text-ink"
        >
          <Check className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      ) : null}
    </div>
  );
}
