"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  FileText,
  OctagonAlert,
  Plus,
  RefreshCw,
  Route,
  Sparkles,
} from "lucide-react";
import { Button, ButtonLink } from "@/components/shared/Button";
import { Card } from "@/components/shared/Card";
import { EmptyState } from "@/components/shared/EmptyState";
import { Modal } from "@/components/shared/Modal";
import { NotificationsPanel } from "@/components/notifications/NotificationsPanel";
import { JourneyCard } from "@/features/journeys/components/JourneyCard";
import { useLocalJourneys } from "@/features/journeys/hooks/useLocalJourneys";
import {
  buildDashboardSummary,
  formatLastUpdated,
} from "@/features/journeys/services/journeySummary";
import { useLocalNotifications } from "@/features/notifications/hooks/useLocalNotifications";
import { useLocalReports } from "@/features/reports/hooks/useLocalReports";
import { Badge } from "@/components/shared/Badge";

interface DeleteTarget {
  id: string;
  name: string;
}

export function DashboardClient() {
  const {
    mode,
    journeys,
    loading,
    error: awsError,
    deleteJourney,
    loadDemoJourneys,
    refreshJourneys,
  } = useLocalJourneys();
  const { reports } = useLocalReports();
  const { evaluateJourneys } = useLocalNotifications();
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const summary = useMemo(() => buildDashboardSummary(journeys), [journeys]);

  function handleRefresh() {
    setActionError(null);
    refreshJourneys();
    const emitted = evaluateJourneys(journeys);
    setStatusMessage(
      emitted.length > 0
        ? `Recalculated all journeys. Generated ${emitted.length} new risk ${
            emitted.length === 1 ? "alert" : "alerts"
          }.`
        : "Recalculated connection risk. No risk transitions detected."
    );
  }

  function handleLoadDemo() {
    loadDemoJourneys();
    setStatusMessage("Loaded 3 demonstration sample journeys into local storage.");
  }

  async function confirmDelete() {
    if (!deleteTarget) {
      return;
    }
    setActionError(null);
    const res = await deleteJourney(deleteTarget.id);
    if (!res.ok) {
      setActionError(
        `${res.error.message} Unable to delete "${deleteTarget.name}". Please retry.`
      );
      setDeleteTarget(null);
      return;
    }
    setStatusMessage(`Deleted "${deleteTarget.name}".`);
    setDeleteTarget(null);
  }

  const distribution = [
    {
      label: "Safe",
      count: summary.safeConnections,
      color: "bg-risk-safe",
      text: "text-emerald-700",
    },
    {
      label: "Moderate",
      count: summary.moderateConnections,
      color: "bg-risk-moderate",
      text: "text-amber-700",
    },
    {
      label: "High",
      count: summary.highConnections,
      color: "bg-risk-high",
      text: "text-orange-700",
    },
    {
      label: "Critical",
      count: summary.criticalConnections,
      color: "bg-risk-critical",
      text: "text-red-700",
    },
  ];

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <ButtonLink href="/journeys/new" size="sm">
            <Plus className="h-4 w-4" aria-hidden="true" />
            Plan Journey
          </ButtonLink>
          <Button variant="secondary" size="sm" onClick={handleRefresh}>
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            {loading ? "Syncing..." : "Refresh Status"}
          </Button>
          {mode === "local" ? (
            <Button variant="ghost" size="sm" onClick={handleLoadDemo}>
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Load Demo Journeys
            </Button>
          ) : null}
        </div>

        {statusMessage ? (
          <p className="text-xs text-blue-700" aria-live="polite">
            {statusMessage}
          </p>
        ) : null}
      </div>

      {awsError || actionError ? (
        <Card className="border-risk-critical/50 bg-risk-critical/10 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-red-800">
            <span role="alert">{awsError ?? actionError}</span>
            <Button variant="secondary" size="sm" onClick={handleRefresh}>
              Retry
            </Button>
          </div>
        </Card>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium tracking-wide text-ink-muted uppercase">
              Saved Journeys
            </span>
            <Route className="h-4 w-4 text-primary" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-ink">
            {summary.totalJourneys}
          </p>
          <p className="mt-1 text-xs text-ink-muted">
            {summary.totalConnections} tracked{" "}
            {summary.totalConnections === 1 ? "connection" : "connections"}
          </p>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium tracking-wide text-ink-muted uppercase">
              Safe Connections
            </span>
            <CheckCircle2 className="h-4 w-4 text-risk-safe" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-emerald-700">
            {summary.safeConnections}
          </p>
          <p className="mt-1 text-xs text-ink-muted">20 min or more margin</p>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium tracking-wide text-ink-muted uppercase">
              At-Risk Connections
            </span>
            <AlertTriangle
              className="h-4 w-4 text-risk-high"
              aria-hidden="true"
            />
          </div>
          <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-orange-700">
            {summary.atRiskConnections}
          </p>
          <p className="mt-1 text-xs text-ink-muted">
            {summary.moderateConnections} moderate · {summary.highConnections} high
          </p>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium tracking-wide text-ink-muted uppercase">
              Critical Connections
            </span>
            <OctagonAlert
              className="h-4 w-4 text-risk-critical"
              aria-hidden="true"
            />
          </div>
          <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-red-700">
            {summary.criticalConnections}
          </p>
          <p className="mt-1 text-xs text-ink-muted">Negative margin</p>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-ink">
              Connection Risk Distribution
            </h2>
            <span className="font-mono text-xs text-ink-muted">
              {summary.totalConnections} total
            </span>
          </div>

          {summary.totalConnections === 0 ? (
            <p className="mt-4 text-sm text-ink-muted">
              Save a multi-leg journey or load demonstration journeys to view
              risk distribution across connections.
            </p>
          ) : (
            <div className="mt-5 flex flex-col gap-4">
              <div className="flex h-4 w-full overflow-hidden rounded-full bg-surface-elevated">
                {distribution.map((segment) => {
                  if (segment.count === 0) {
                    return null;
                  }
                  const widthPercent =
                    (segment.count / summary.totalConnections) * 100;
                  return (
                    <div
                      key={segment.label}
                      className={segment.color}
                      style={{ width: `${widthPercent}%` }}
                      title={`${segment.label}: ${segment.count}`}
                    />
                  );
                })}
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {distribution.map((segment) => (
                  <div
                    key={segment.label}
                    className="rounded-lg border border-border-subtle bg-canvas/60 px-3 py-2"
                  >
                    <p className={`font-mono text-lg font-semibold tabular-nums ${segment.text}`}>
                      {segment.count}
                    </p>
                    <p className="text-xs text-ink-muted">{segment.label}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </Card>

        <Card className="lg:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-ink">
              Recent Delay Reports
            </h2>
            <ButtonLink href="/reports" variant="ghost" size="sm">
              Manage Reports
            </ButtonLink>
          </div>
          {reports.length === 0 ? (
            <EmptyState
              className="mt-4 py-6"
              icon={<FileText className="h-5 w-5" aria-hidden="true" />}
              title="No manual delay reports yet"
              description="Log unverified passenger updates or demonstration samples in the Delay Reports module."
              action={
                <ButtonLink href="/reports" variant="secondary" size="sm">
                  Submit Delay Report
                </ButtonLink>
              }
            />
          ) : (
            <ul className="mt-4 flex flex-col gap-2.5">
              {reports.slice(0, 3).map((report) => (
                <li
                  key={report.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-border-subtle bg-canvas/65 px-3 py-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-semibold text-ink">
                        {report.trainNumber}
                      </span>
                      <Badge
                        variant={report.source === "DEMO" ? "demo" : "neutral"}
                      >
                        {report.source === "DEMO" ? "Demo" : "Manual"}
                      </Badge>
                    </div>
                    <p className="mt-0.5 truncate text-ink-muted">
                      {report.station} · {formatLastUpdated(report.reportedAt)}
                    </p>
                  </div>
                  <span className="shrink-0 font-mono font-semibold tabular-nums text-amber-700">
                    +{report.delayMinutes}m
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <NotificationsPanel />

      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold text-ink">
              Upcoming Saved Journeys
            </h2>
            <p className="text-sm text-ink-muted">
              Stored locally in your browser until AWS persistence is enabled.
            </p>
          </div>
          {summary.totalJourneys > 0 ? (
            <ButtonLink href="/journeys" variant="ghost" size="sm">
              View all journeys
            </ButtonLink>
          ) : null}
        </div>

        {summary.upcomingJourneys.length === 0 ? (
          <EmptyState
            icon={<Route className="h-5 w-5" aria-hidden="true" />}
            title="No saved journeys yet"
            description="Plan your first connecting train journey or load clearly labelled demonstration journeys to explore risk tracking."
            action={
              <div className="flex flex-wrap items-center justify-center gap-2">
                <ButtonLink href="/journeys/new" size="sm">
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Plan Your First Journey
                </ButtonLink>
                <Button variant="secondary" size="sm" onClick={handleLoadDemo}>
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  Load Demo Journeys
                </Button>
              </div>
            }
          />
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {summary.upcomingJourneys.map((item) => (
              <JourneyCard
                key={item.journey.id}
                item={item}
                onDeleteRequest={(id, name) => setDeleteTarget({ id, name })}
              />
            ))}
          </div>
        )}
      </div>

      <Modal
        open={deleteTarget !== null}
        title="Delete saved journey?"
        description={
          deleteTarget
            ? `This removes "${deleteTarget.name}" from your local storage. You can re-create it anytime.`
            : undefined
        }
        onClose={() => setDeleteTarget(null)}
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              className="bg-risk-critical hover:bg-red-600"
              onClick={confirmDelete}
            >
              Delete Journey
            </Button>
          </>
        }
      />
    </div>
  );
}
