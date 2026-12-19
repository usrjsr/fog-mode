"use client";

import { useState, type FormEvent } from "react";
import { AlertCircle } from "lucide-react";
import { Button } from "@/components/shared/Button";
import { Input } from "@/components/shared/Input";
import { Select, type SelectOption } from "@/components/shared/Select";
import {
  DEFAULT_TRANSFER_BUFFER_MINUTES,
  parseTimeToMinutes,
} from "@/features/journeys/services/journeyBuilder";
import { buildLegFromManualInput } from "@/features/journeys/services/unifiedJourneyService";
import type { JourneyLeg } from "@/types/journey";

interface ManualLegPanelProps {
  defaultJourneyDate: string;
  suggestedDepartureStation: string;
  nextLegSequence: number;
  editingLeg?: JourneyLeg | null;
  onSaveLeg: (leg: JourneyLeg) => void;
  onCancel?: () => void;
}

const SOURCE_OPTIONS: readonly SelectOption[] = [
  { value: "MANUAL", label: "Manual entry" },
  { value: "DEMO", label: "Demonstration sample" },
] as const;

export function ManualLegPanel({
  defaultJourneyDate,
  suggestedDepartureStation,
  nextLegSequence,
  editingLeg,
  onSaveLeg,
  onCancel,
}: ManualLegPanelProps) {
  const [trainNumber, setTrainNumber] = useState(editingLeg?.trainNumber ?? "");
  const [trainName, setTrainName] = useState(editingLeg?.trainName ?? "");
  const [journeyDate, setJourneyDate] = useState(
    editingLeg?.journeyDate ?? defaultJourneyDate
  );
  const [departureStation, setDepartureStation] = useState(
    editingLeg?.departureStation ?? suggestedDepartureStation
  );
  const [arrivalStation, setArrivalStation] = useState(
    editingLeg?.arrivalStation ?? ""
  );
  const [departureTime, setDepartureTime] = useState(
    editingLeg?.departureTime ?? ""
  );
  const [arrivalTime, setArrivalTime] = useState(editingLeg?.arrivalTime ?? "");
  const [arrivesNextDay, setArrivesNextDay] = useState(
    editingLeg ? editingLeg.arrivalDayOffset > editingLeg.departureDayOffset : false
  );
  const [delayMinutes, setDelayMinutes] = useState(
    String(editingLeg?.estimatedDelayMinutes ?? 0)
  );
  const [transferBufferMinutes, setTransferBufferMinutes] = useState(
    String(editingLeg?.transferBufferMinutes ?? DEFAULT_TRANSFER_BUFFER_MINUTES)
  );
  const [source, setSource] = useState<"MANUAL" | "DEMO">(
    editingLeg?.source === "DEMO" ? "DEMO" : "MANUAL"
  );
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!trainNumber.trim() || !trainName.trim()) {
      setError("Enter both train number and train name.");
      return;
    }
    if (!departureStation.trim() || !arrivalStation.trim()) {
      setError("Enter both departure and arrival stations.");
      return;
    }
    if (
      departureStation.trim().toLowerCase() ===
      arrivalStation.trim().toLowerCase()
    ) {
      setError("Arrival station must differ from departure station.");
      return;
    }

    const depMin = parseTimeToMinutes(departureTime);
    const arrMin = parseTimeToMinutes(arrivalTime);
    if (depMin === null || arrMin === null) {
      setError("Enter valid scheduled departure and arrival times (HH:MM).");
      return;
    }

    if (arrMin + (arrivesNextDay ? 1440 : 0) <= depMin) {
      setError(
        "Arrival must be after departure. Enable Next day for overnight trains."
      );
      return;
    }

    const delayNum = Number(delayMinutes);
    const bufferNum = Number(transferBufferMinutes);
    if (!Number.isFinite(delayNum) || delayNum < 0) {
      setError("Estimated delay must be a non-negative number.");
      return;
    }
    if (!Number.isFinite(bufferNum) || bufferNum < 0) {
      setError("Transfer buffer must be a non-negative number.");
      return;
    }

    setError(null);
    const leg = buildLegFromManualInput(
      {
        id: editingLeg?.id,
        trainNumber,
        trainName,
        journeyDate,
        departureStation,
        arrivalStation,
        departureTime,
        arrivalTime,
        arrivesNextDay,
        estimatedDelayMinutes: delayNum,
        transferBufferMinutes: bufferNum,
        source,
      },
      nextLegSequence,
      editingLeg ?? undefined
    );

    onSaveLeg(leg);

    if (!editingLeg) {
      setTrainNumber("");
      setTrainName("");
      setDepartureStation(leg.arrivalStation);
      setArrivalStation("");
      setDepartureTime("");
      setArrivalTime("");
      setArrivesNextDay(false);
      setDelayMinutes("0");
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="flex flex-col gap-4 rounded-xl border border-border-subtle bg-canvas/55 p-4 sm:p-5"
    >
      {error ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-risk-critical/50 bg-risk-critical/10 p-3 text-xs text-red-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2">
        <Input
          id={`manual-train-number-${editingLeg?.id ?? "new"}`}
          label="Train Number"
          placeholder="e.g. 12345"
          value={trainNumber}
          required
          onChange={(event) => setTrainNumber(event.target.value)}
        />
        <Input
          id={`manual-train-name-${editingLeg?.id ?? "new"}`}
          label="Train Name"
          placeholder="e.g. Demo Express"
          value={trainName}
          required
          onChange={(event) => setTrainName(event.target.value)}
        />
        <Input
          id={`manual-dep-station-${editingLeg?.id ?? "new"}`}
          label="Departure Station"
          placeholder="e.g. Patna Junction"
          value={departureStation}
          required
          onChange={(event) => setDepartureStation(event.target.value)}
        />
        <Input
          id={`manual-arr-station-${editingLeg?.id ?? "new"}`}
          label="Arrival Station"
          placeholder="e.g. Prayagraj Junction"
          value={arrivalStation}
          required
          onChange={(event) => setArrivalStation(event.target.value)}
        />
        <Input
          id={`manual-dep-time-${editingLeg?.id ?? "new"}`}
          label="Scheduled Departure"
          type="time"
          value={departureTime}
          required
          onChange={(event) => setDepartureTime(event.target.value)}
        />
        <Input
          id={`manual-arr-time-${editingLeg?.id ?? "new"}`}
          label="Scheduled Arrival"
          type="time"
          value={arrivalTime}
          required
          onChange={(event) => setArrivalTime(event.target.value)}
        />
        <div className="sm:col-span-2">
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-ink-muted">
            <input
              type="checkbox"
              checked={arrivesNextDay}
              onChange={(event) => setArrivesNextDay(event.target.checked)}
              className="h-4 w-4 rounded border-border-strong bg-canvas accent-primary"
            />
            <span>Arrives the next day (overnight train)</span>
          </label>
        </div>
        <Input
          id={`manual-date-${editingLeg?.id ?? "new"}`}
          label="Leg Date"
          type="date"
          value={journeyDate}
          onChange={(event) => setJourneyDate(event.target.value)}
        />
        <Select
          id={`manual-source-${editingLeg?.id ?? "new"}`}
          label="Source Label"
          options={SOURCE_OPTIONS}
          value={source}
          onChange={(event) =>
            setSource(event.target.value === "DEMO" ? "DEMO" : "MANUAL")
          }
        />
        <Input
          id={`manual-delay-${editingLeg?.id ?? "new"}`}
          label="Estimated Delay (min)"
          type="number"
          min={0}
          value={delayMinutes}
          onChange={(event) => setDelayMinutes(event.target.value)}
        />
        <Input
          id={`manual-buffer-${editingLeg?.id ?? "new"}`}
          label="Transfer Buffer After Leg (min)"
          type="number"
          min={0}
          value={transferBufferMinutes}
          onChange={(event) => setTransferBufferMinutes(event.target.value)}
        />
      </div>

      <div className="flex flex-wrap justify-end gap-2">
        {onCancel ? (
          <Button variant="ghost" size="sm" onClick={onCancel}>
            Cancel
          </Button>
        ) : null}
        <Button type="submit" size="sm">
          {editingLeg ? "Save Train Changes" : "Add Train to Journey"}
        </Button>
      </div>
    </form>
  );
}
