"use client";

import { useMemo, useState, type FormEvent } from "react";
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  ShieldAlert,
  Sparkles,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/shared/Badge";
import { Button } from "@/components/shared/Button";
import { Card } from "@/components/shared/Card";
import { EmptyState } from "@/components/shared/EmptyState";
import { Input } from "@/components/shared/Input";
import { Select, type SelectOption } from "@/components/shared/Select";
import { formatLastUpdated } from "@/features/journeys/services/journeySummary";
import { useLocalReports } from "@/features/reports/hooks/useLocalReports";
import {
  buildDelayReportFromForm,
  validateDelayReportForm,
} from "@/features/reports/schemas/reportValidation";
import { resolveConfidence } from "@/features/risk-engine/services/connectionRiskEngine";
import type { DelayReportFormValues } from "@/types/report";

const SOURCE_OPTIONS: readonly SelectOption[] = [
  { value: "MANUAL", label: "Manual passenger report" },
  { value: "DEMO", label: "Demonstration sample data" },
] as const;

const SOURCE_LABELS = {
  MANUAL: "Manual Report",
  DEMO: "Demo Sample",
  THIRD_PARTY_LIVE: "Third-Party Live",
  VERIFIED_EXTERNAL: "Verified External",
} as const;

function parseReportSource(value: string): "MANUAL" | "DEMO" {
  if (value === "DEMO") {
    return "DEMO";
  }
  return "MANUAL";
}

function createEmptyReportForm(): DelayReportFormValues {
  return {
    trainNumber: "",
    trainName: "",
    station: "",
    delayMinutes: "0",
    reportedAt: "",
    source: "MANUAL",
    description: "",
  };
}

export function ReportsClient() {
  const { mode, reports, error: apiError, saveReport, deleteReport } =
    useLocalReports();
  const [values, setValues] = useState<DelayReportFormValues>(() =>
    createEmptyReportForm()
  );
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [submittedNotice, setSubmittedNotice] = useState<string | null>(null);
  const [filterTrain, setFilterTrain] = useState("");

  const validation = useMemo(() => {
    if (!hasSubmitted) {
      return { isValid: true, errors: {}, errorCount: 0 };
    }
    return validateDelayReportForm(values);
  }, [hasSubmitted, values]);

  const filteredReports = useMemo(() => {
    const query = filterTrain.trim().toLowerCase();
    if (!query) {
      return reports;
    }
    return reports.filter(
      (report) =>
        report.trainNumber.toLowerCase().includes(query) ||
        report.station.toLowerCase().includes(query)
    );
  }, [filterTrain, reports]);

  function loadDemoReport() {
    const now = new Date();
    const localIso = new Date(now.getTime() - now.getTimezoneOffset() * 60000)
      .toISOString()
      .slice(0, 16);

    setHasSubmitted(false);
    setSubmittedNotice(null);
    setValues({
      trainNumber: "12345",
      trainName: "Demo Express",
      station: "Prayagraj Junction",
      delayMinutes: "15",
      reportedAt: localIso,
      source: "DEMO",
      description: "Simulated fog-related delay sample for demonstration.",
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setHasSubmitted(true);
    const result = validateDelayReportForm(values);
    if (!result.isValid) {
      setSubmittedNotice(null);
      return;
    }

    const report = buildDelayReportFromForm(values);
    const saveRes = await saveReport(report);
    if (!saveRes.ok) {
      setSubmittedNotice(null);
      return;
    }

    setSubmittedNotice(
      `Saved ${SOURCE_LABELS[report.source]} for train ${report.trainNumber} (+${report.delayMinutes} min at ${report.station}).`
    );
    setHasSubmitted(false);
    setValues(createEmptyReportForm());
  }

  return (
    <div className="grid items-start gap-8 lg:grid-cols-12">
      <Card className="lg:col-span-5">
        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
          <div className="flex flex-wrap items-start justify-between gap-2 border-b border-border-subtle pb-4">
            <div>
              <h2 className="text-lg font-semibold text-ink">
                Submit Delay Report
              </h2>
              <p className="mt-0.5 text-xs text-ink-muted">
                Manual reports are unverified and labelled with medium
                confidence.
              </p>
            </div>
            <Button variant="secondary" size="sm" onClick={loadDemoReport}>
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Fill Demo
            </Button>
          </div>

          {hasSubmitted && !validation.isValid ? (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-risk-critical/50 bg-risk-critical/10 p-3 text-xs text-red-800"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                Please fix {validation.errorCount}{" "}
                {validation.errorCount === 1 ? "field" : "fields"} below.
              </span>
            </div>
          ) : null}

          {apiError ? (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-risk-critical/50 bg-risk-critical/10 p-3 text-xs text-red-800"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{apiError} Please retry.</span>
            </div>
          ) : null}

          {submittedNotice ? (
            <div
              role="status"
              className="flex items-start gap-2 rounded-lg border border-risk-safe/40 bg-risk-safe/10 p-3 text-xs text-emerald-800"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{submittedNotice}</span>
            </div>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              id="report-train-number"
              label="Train Number"
              placeholder="e.g. 12345"
              value={values.trainNumber}
              error={validation.errors.trainNumber}
              required
              onChange={(event) =>
                setValues((prev) => ({
                  ...prev,
                  trainNumber: event.target.value,
                }))
              }
            />
            <Input
              id="report-train-name"
              label="Train Name (Optional)"
              placeholder="e.g. Demo Express"
              value={values.trainName}
              onChange={(event) =>
                setValues((prev) => ({
                  ...prev,
                  trainName: event.target.value,
                }))
              }
            />
          </div>

          <Input
            id="report-station"
            label="Station"
            placeholder="e.g. Prayagraj Junction"
            value={values.station}
            error={validation.errors.station}
            required
            onChange={(event) =>
              setValues((prev) => ({ ...prev, station: event.target.value }))
            }
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              id="report-delay"
              label="Reported Delay (min)"
              type="number"
              min={0}
              step={1}
              value={values.delayMinutes}
              error={validation.errors.delayMinutes}
              required
              onChange={(event) =>
                setValues((prev) => ({
                  ...prev,
                  delayMinutes: event.target.value,
                }))
              }
            />
            <Input
              id="report-timestamp"
              label="Report Time"
              type="datetime-local"
              value={values.reportedAt}
              error={validation.errors.reportedAt}
              required
              onChange={(event) =>
                setValues((prev) => ({
                  ...prev,
                  reportedAt: event.target.value,
                }))
              }
            />
          </div>

          <Select
            id="report-source"
            label="Source Type"
            options={SOURCE_OPTIONS}
            value={values.source}
            error={validation.errors.source}
            hint="Unverified reports are never presented as official railway status."
            onChange={(event) =>
              setValues((prev) => ({
                ...prev,
                source: parseReportSource(event.target.value),
              }))
            }
          />

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="report-description"
              className="text-xs font-medium tracking-wide text-ink-muted uppercase"
            >
              Notes (Optional)
            </label>
            <textarea
              id="report-description"
              rows={3}
              placeholder="Visibility notes, platform announcements, or context."
              value={values.description}
              onChange={(event) =>
                setValues((prev) => ({
                  ...prev,
                  description: event.target.value,
                }))
              }
              className="w-full rounded-lg border border-border-strong bg-canvas/80 px-3 py-2 text-sm text-ink placeholder:text-ink-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            />
          </div>

          <Button type="submit" size="md" className="w-full">
            Save Delay Report
          </Button>
        </form>
      </Card>

      <div className="flex flex-col gap-4 lg:col-span-7">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-ink">
              Reported Delays ({reports.length})
            </h2>
            <p className="text-xs text-ink-muted">
              {mode === "aws"
                ? "Synced with AWS API Gateway and DynamoDB."
                : "Stored locally in your browser; DynamoDB adapter ready for AWS deployment."}
            </p>
          </div>
          <div className="w-full sm:w-56">
            <Input
              id="report-filter"
              label="Filter"
              placeholder="Train number or station"
              value={filterTrain}
              onChange={(event) => setFilterTrain(event.target.value)}
            />
          </div>
        </div>

        {filteredReports.length === 0 ? (
          <EmptyState
            icon={<FileText className="h-5 w-5" aria-hidden="true" />}
            title={
              reports.length === 0
                ? "No delay reports submitted yet"
                : "No reports match your filter"
            }
            description={
              reports.length === 0
                ? "Submit a manual passenger report or fill a clearly labelled demonstration sample on the left."
                : "Clear or adjust the train number/station filter to view all reports."
            }
          />
        ) : (
          <div className="flex flex-col gap-3">
            {filteredReports.map((report) => {
              const confidence = resolveConfidence(report.source);
              return (
                <Card key={report.id} className="p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-sm font-semibold text-ink">
                          Train {report.trainNumber}
                        </span>
                        {report.trainName ? (
                          <span className="text-xs text-ink-muted">
                            {report.trainName}
                          </span>
                        ) : null}
                        <Badge
                          variant={report.source === "DEMO" ? "demo" : "neutral"}
                        >
                          {SOURCE_LABELS[report.source]}
                        </Badge>
                      </div>
                      <p className="mt-1 text-xs text-ink-muted">
                        Station:{" "}
                        <span className="font-medium text-ink">
                          {report.station}
                        </span>{" "}
                        · Reported {formatLastUpdated(report.reportedAt)}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="rounded-md border border-risk-moderate/35 bg-risk-moderate/12 px-2.5 py-1 font-mono text-xs font-semibold tabular-nums text-amber-800">
                        +{report.delayMinutes}m
                      </span>
                      <button
                        type="button"
                        onClick={() => deleteReport(report.id)}
                        aria-label={`Delete report for train ${report.trainNumber}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-risk-critical/12 hover:text-red-700"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  {report.description ? (
                    <p className="mt-2.5 text-xs leading-5 text-ink-muted">
                      {report.description}
                    </p>
                  ) : null}

                  <div className="mt-3 flex items-center gap-2 border-t border-border-subtle pt-2.5 text-[11px] text-ink-muted">
                    <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Data confidence: {confidence}</span>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
