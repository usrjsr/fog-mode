"use client";

import { useState, type FormEvent } from "react";
import { AlertCircle, ArrowRight, Loader2, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/shared/Badge";
import { Button } from "@/components/shared/Button";
import { Input } from "@/components/shared/Input";
import { buildLegFromPnr } from "@/features/journeys/services/unifiedJourneyService";
import { PNRConsentDialog } from "@/features/tracking/components/PNRConsentDialog";
import {
  defaultLokoProvider,
  isValidPnr,
  maskPnr,
} from "@/infrastructure/adapters/lokoRailwayProvider";
import type { JourneyLeg } from "@/types/journey";
import type { NormalizedPnr, NormalizedTrainSchedule } from "@/types/railway";

interface PnrLegPanelProps {
  defaultJourneyDate: string;
  nextLegSequence: number;
  onAddLeg: (leg: JourneyLeg) => void;
}

export function PnrLegPanel({
  defaultJourneyDate,
  nextLegSequence,
  onAddLeg,
}: PnrLegPanelProps) {
  const [pnrInput, setPnrInput] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);
  const [consentOpen, setConsentOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [preview, setPreview] = useState<{
    pnr: string;
    normalized: NormalizedPnr;
    schedule: NormalizedTrainSchedule | null;
  } | null>(null);

  function handleRequestLookup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setApiError(null);
    const cleaned = pnrInput.replace(/\s+/g, "");
    if (!isValidPnr(cleaned)) {
      setValidationError("Enter a valid 10-digit PNR number.");
      return;
    }
    setValidationError(null);
    setConsentOpen(true);
  }

  async function handleConfirmedLookup() {
    const cleaned = pnrInput.replace(/\s+/g, "");
    setConsentOpen(false);
    setLoading(true);
    setApiError(null);
    setPreview(null);

    const pnrResult = await defaultLokoProvider.getPnrDetails(cleaned);
    if (!pnrResult.ok) {
      setLoading(false);
      setApiError(pnrResult.error.message);
      return;
    }

    const scheduleResult = await defaultLokoProvider.getTrainSchedule(
      pnrResult.data.trainNumber
    );

    setLoading(false);
    setPreview({
      pnr: cleaned,
      normalized: pnrResult.data,
      schedule: scheduleResult.ok ? scheduleResult.data : null,
    });
  }

  function handleAddToJourney() {
    if (!preview) {
      return;
    }
    const leg = buildLegFromPnr({
      pnr: preview.pnr,
      normalized: preview.normalized,
      schedule: preview.schedule,
      fallbackDate: defaultJourneyDate,
      sequence: nextLegSequence,
    });
    onAddLeg(leg);
    setPnrInput("");
    setPreview(null);
  }

  return (
    <div className="flex flex-col gap-4 rounded-xl border border-border-subtle bg-canvas/55 p-4 sm:p-5">
      <form onSubmit={handleRequestLookup} noValidate className="flex flex-col gap-3">
        <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
          <Input
            id="unified-pnr-input"
            label="10-Digit PNR Number"
            placeholder="e.g. 1234567890"
            inputMode="numeric"
            maxLength={10}
            autoComplete="off"
            value={pnrInput}
            error={validationError ?? undefined}
            onChange={(event) => {
              setPnrInput(event.target.value.replace(/\D/g, "").slice(0, 10));
              if (validationError) {
                setValidationError(null);
              }
            }}
          />
          <Button type="submit" disabled={loading} className="h-10">
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Fetching...
              </>
            ) : (
              "Fetch Train Details"
            )}
          </Button>
        </div>

        <p className="flex items-start gap-2 text-[11px] leading-5 text-ink-muted">
          <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
          <span>
            Your PNR is sent directly from your browser to Loko (
            <code>lokox.devh.in</code>) only after explicit consent. Passenger
            details and raw PNR values are never stored or logged.
          </span>
        </p>
      </form>

      {apiError ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-risk-critical/50 bg-risk-critical/10 p-3 text-xs text-red-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{apiError}</span>
        </div>
      ) : null}

      {preview ? (
        <div className="rounded-lg border border-risk-safe/40 bg-surface p-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="font-mono text-[11px] font-semibold tracking-widest text-emerald-700 uppercase">
                PNR Preview · {maskPnr(preview.pnr)}
              </p>
              <p className="mt-1 text-sm font-semibold text-ink">
                {preview.normalized.trainNumber} · {preview.normalized.trainName}
              </p>
            </div>
            <Badge variant="demo">Third-Party Live</Badge>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-ink">
            <span>
              {preview.normalized.boardingStationName} (
              {preview.normalized.boardingStationCode})
            </span>
            <ArrowRight className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
            <span>
              {preview.normalized.destinationStationName} (
              {preview.normalized.destinationStationCode})
            </span>
          </div>

          {preview.normalized.journeyDate ? (
            <p className="mt-1.5 font-mono text-[11px] text-ink-muted">
              Date: {preview.normalized.journeyDate}
            </p>
          ) : null}

          <div className="mt-4 flex flex-wrap justify-end gap-2 border-t border-border-subtle pt-3">
            <Button variant="ghost" size="sm" onClick={() => setPreview(null)}>
              Discard
            </Button>
            <Button size="sm" onClick={handleAddToJourney}>
              Add Train to Journey
            </Button>
          </div>
        </div>
      ) : null}

      <PNRConsentDialog
        open={consentOpen}
        onCancel={() => setConsentOpen(false)}
        onConfirm={handleConfirmedLookup}
      />
    </div>
  );
}
