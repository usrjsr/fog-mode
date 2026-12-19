"use client";

import { useState, type FormEvent } from "react";
import { AlertCircle, ArrowRight, Loader2, Search, TrainFront } from "lucide-react";
import { Badge } from "@/components/shared/Badge";
import { Button } from "@/components/shared/Button";
import { Input } from "@/components/shared/Input";
import { Select, type SelectOption } from "@/components/shared/Select";
import { buildLegFromScheduleSlice } from "@/features/journeys/services/unifiedJourneyService";
import { validateRouteStopsSelection } from "@/features/tracking/services/liveTrackingService";
import { defaultLokoProvider } from "@/infrastructure/adapters/lokoRailwayProvider";
import type { JourneyLeg } from "@/types/journey";
import type {
  NormalizedTrainSchedule,
  StationSearchResult,
  TrainSearchResult,
} from "@/types/railway";

interface TrainSearchLegPanelProps {
  defaultJourneyDate: string;
  suggestedBoardingStation: string;
  nextLegSequence: number;
  onAddLeg: (leg: JourneyLeg) => void;
}

export function TrainSearchLegPanel({
  defaultJourneyDate,
  suggestedBoardingStation,
  nextLegSequence,
  onAddLeg,
}: TrainSearchLegPanelProps) {
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [trainResults, setTrainResults] = useState<TrainSearchResult[] | null>(
    null
  );

  const [selectedTrain, setSelectedTrain] = useState<TrainSearchResult | null>(
    null
  );
  const [loadingSchedule, setLoadingSchedule] = useState(false);
  const [schedule, setSchedule] = useState<NormalizedTrainSchedule | null>(null);
  const [scheduleError, setScheduleError] = useState<string | null>(null);

  const [journeyDate, setJourneyDate] = useState(defaultJourneyDate);
  const [boardingCode, setBoardingCode] = useState("");
  const [destinationCode, setDestinationCode] = useState("");
  const [stationQuery, setStationQuery] = useState("");
  const [stationHints, setStationHints] = useState<StationSearchResult[]>([]);
  const [routeError, setRouteError] = useState<string | null>(null);

  async function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSearchError(null);
    setSelectedTrain(null);
    setSchedule(null);
    setScheduleError(null);
    setRouteError(null);

    if (query.trim().length < 2) {
      setSearchError("Enter at least 2 characters of a train number or name.");
      return;
    }

    setSearching(true);
    const res = await defaultLokoProvider.searchTrains(query);
    setSearching(false);

    if (!res.ok) {
      setSearchError(res.error.message);
      setTrainResults(null);
      return;
    }

    setTrainResults(res.data);
  }

  async function handleSelectTrain(train: TrainSearchResult) {
    setSelectedTrain(train);
    setSchedule(null);
    setScheduleError(null);
    setRouteError(null);
    setLoadingSchedule(true);

    const res = await defaultLokoProvider.getTrainSchedule(train.trainNumber);
    setLoadingSchedule(false);

    if (!res.ok) {
      setScheduleError(res.error.message);
      return;
    }

    setSchedule(res.data);
    if (!journeyDate && defaultJourneyDate) {
      setJourneyDate(defaultJourneyDate);
    }

    const normalizedHint = suggestedBoardingStation.trim().toLowerCase();
    const matchedStart = normalizedHint
      ? res.data.stops.find(
          (stop) =>
            stop.code.toLowerCase() === normalizedHint ||
            stop.name.toLowerCase() === normalizedHint
        )
      : undefined;

    setBoardingCode(matchedStart?.code ?? res.data.stops[0].code);
    setDestinationCode(res.data.stops[res.data.stops.length - 1].code);
  }

  async function handleStationLookup() {
    if (stationQuery.trim().length < 2) {
      return;
    }
    const res = await defaultLokoProvider.searchStations(stationQuery);
    if (res.ok) {
      setStationHints(res.data.slice(0, 6));
    }
  }

  function handleAddToJourney() {
    if (!schedule) {
      return;
    }
    const dateToUse = journeyDate.trim() || defaultJourneyDate;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateToUse)) {
      setRouteError("Select a valid journey date before adding this train.");
      return;
    }

    const slice = validateRouteStopsSelection(
      schedule,
      boardingCode,
      destinationCode
    );
    if (!slice.ok) {
      setRouteError(slice.message);
      return;
    }

    const leg = buildLegFromScheduleSlice({
      schedule,
      boardingStop: slice.boardingStop,
      destinationStop: slice.destinationStop,
      journeyDate: dateToUse,
      sequence: nextLegSequence,
    });

    onAddLeg(leg);
    setSelectedTrain(null);
    setSchedule(null);
    setTrainResults(null);
    setQuery("");
    setRouteError(null);
  }

  const stopOptions: SelectOption[] = schedule
    ? schedule.stops.map((stop) => ({
        value: stop.code,
        label: `${stop.name} (${stop.code}) · Day ${stop.day}`,
      }))
    : [];

  const previewSlice =
    schedule && boardingCode && destinationCode
      ? validateRouteStopsSelection(schedule, boardingCode, destinationCode)
      : null;

  return (
    <div className="flex flex-col gap-4 rounded-xl border border-border-subtle bg-canvas/55 p-4 sm:p-5">
      <form onSubmit={handleSearch} className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
        <Input
          id="unified-train-search"
          label="Train Number or Name"
          placeholder="e.g. 12951 or Rajdhani"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <Button type="submit" disabled={searching} className="h-10">
          {searching ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Searching...
            </>
          ) : (
            <>
              <Search className="h-4 w-4" aria-hidden="true" />
              Search Trains
            </>
          )}
        </Button>
      </form>

      {searchError ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-risk-critical/50 bg-risk-critical/10 p-3 text-xs text-red-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{searchError}</span>
        </div>
      ) : null}

      {trainResults && trainResults.length === 0 ? (
        <p className="text-xs text-ink-muted">
          No matching trains found for &ldquo;{query.trim()}&rdquo;.
        </p>
      ) : null}

      {trainResults && trainResults.length > 0 && !selectedTrain ? (
        <div className="flex flex-col gap-2">
          <p className="font-mono text-[11px] font-semibold tracking-widest text-primary uppercase">
            Select a train ({trainResults.length} matches)
          </p>
          <div className="grid max-h-60 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
            {trainResults.map((train) => (
              <button
                key={train.trainNumber}
                type="button"
                onClick={() => handleSelectTrain(train)}
                className="flex items-center justify-between gap-2 rounded-lg border border-border-subtle bg-surface px-3 py-2.5 text-left transition-colors hover:border-primary/60 hover:bg-surface-elevated"
              >
                <div className="min-w-0">
                  <p className="font-mono text-xs font-semibold text-primary">
                    {train.trainNumber}
                  </p>
                  <p className="truncate text-xs text-ink">{train.trainName}</p>
                </div>
                <TrainFront className="h-4 w-4 shrink-0 text-ink-muted" aria-hidden="true" />
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {loadingSchedule ? (
        <div className="flex items-center gap-2 text-xs text-ink-muted">
          <Loader2 className="h-4 w-4 animate-spin text-primary" aria-hidden="true" />
          Loading schedule for {selectedTrain?.trainNumber}...
        </div>
      ) : null}

      {scheduleError ? (
        <p className="text-xs text-red-700" role="alert">
          {scheduleError}
        </p>
      ) : null}

      {schedule ? (
        <div className="flex flex-col gap-4 rounded-lg border border-border-strong bg-surface p-4">
          <div className="flex flex-wrap items-start justify-between gap-2 border-b border-border-subtle pb-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-semibold text-ink">
                  {schedule.trainNumber} · {schedule.trainName}
                </p>
                <Badge variant="demo">Third-Party Live</Badge>
              </div>
              <p className="mt-0.5 text-[11px] text-ink-muted">
                {schedule.stops.length} halting stops available
              </p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setSelectedTrain(null);
                setSchedule(null);
              }}
            >
              Change Train
            </Button>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <Input
              id="unified-search-date"
              label="Leg Date"
              type="date"
              value={journeyDate}
              onChange={(event) => {
                setJourneyDate(event.target.value);
                setRouteError(null);
              }}
            />
            <Select
              id="unified-search-boarding"
              label="Boarding Station"
              options={stopOptions}
              value={boardingCode}
              onChange={(event) => {
                setBoardingCode(event.target.value);
                setRouteError(null);
              }}
            />
            <Select
              id="unified-search-destination"
              label="Destination Station"
              options={stopOptions}
              value={destinationCode}
              onChange={(event) => {
                setDestinationCode(event.target.value);
                setRouteError(null);
              }}
            />
          </div>

          <div className="grid gap-2 sm:grid-cols-[1fr_auto] sm:items-end">
            <Input
              id="unified-station-autocomplete"
              label="Filter by Station Name or Code"
              placeholder="e.g. Kota or BVI"
              value={stationQuery}
              onChange={(event) => setStationQuery(event.target.value)}
            />
            <Button
              variant="secondary"
              size="sm"
              className="h-10"
              onClick={handleStationLookup}
            >
              Find Station
            </Button>
          </div>

          {stationHints.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {stationHints.map((hint) => {
                const onRoute = schedule.stops.some(
                  (stop) => stop.code === hint.code
                );
                return (
                  <button
                    key={hint.code}
                    type="button"
                    disabled={!onRoute}
                    onClick={() => setBoardingCode(hint.code)}
                    className="rounded-full border border-border-subtle bg-canvas/70 px-2.5 py-1 text-[11px] text-ink-muted hover:border-primary hover:text-ink disabled:opacity-40"
                  >
                    {hint.name} ({hint.code})
                    {onRoute ? "" : " · not on route"}
                  </button>
                );
              })}
            </div>
          ) : null}

          {routeError ? (
            <p className="text-xs text-red-700" role="alert">
              {routeError}
            </p>
          ) : null}

          {previewSlice && previewSlice.ok ? (
            <div className="flex flex-col gap-3 rounded-lg border border-primary/30 bg-primary/8 p-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="text-xs">
                <div className="flex flex-wrap items-center gap-1.5 font-semibold text-ink">
                  <span>
                    {previewSlice.boardingStop.name} (
                    {previewSlice.boardingStop.code})
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
                  <span>
                    {previewSlice.destinationStop.name} (
                    {previewSlice.destinationStop.code})
                  </span>
                </div>
                <p className="mt-0.5 font-mono text-ink-muted">
                  Dep{" "}
                  {previewSlice.boardingStop.departureTime ||
                    previewSlice.boardingStop.arrivalTime}{" "}
                  → Arr{" "}
                  {previewSlice.destinationStop.arrivalTime ||
                    previewSlice.destinationStop.departureTime}
                </p>
              </div>
              <Button size="sm" onClick={handleAddToJourney}>
                Add Train to Journey
              </Button>
            </div>
          ) : previewSlice && !previewSlice.ok ? (
            <p className="text-xs text-amber-700">{previewSlice.message}</p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
