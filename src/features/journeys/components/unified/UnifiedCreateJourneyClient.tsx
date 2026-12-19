"use client";

import { useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { RotateCcw, Sparkles } from "lucide-react";
import { Button } from "@/components/shared/Button";
import { Card } from "@/components/shared/Card";
import { Input } from "@/components/shared/Input";
import {
  AddTrainMethodSelector,
  type AddTrainMethod,
} from "@/features/journeys/components/unified/AddTrainMethodSelector";
import { JourneyReviewSection } from "@/features/journeys/components/unified/JourneyReviewSection";
import { JourneyTimelineSection } from "@/features/journeys/components/unified/JourneyTimelineSection";
import { ManualLegPanel } from "@/features/journeys/components/unified/ManualLegPanel";
import { PnrLegPanel } from "@/features/journeys/components/unified/PnrLegPanel";
import { TrainSearchLegPanel } from "@/features/journeys/components/unified/TrainSearchLegPanel";
import { useLocalJourneys } from "@/features/journeys/hooks/useLocalJourneys";
import {
  analyzeUnifiedJourney,
  finalizeUnifiedJourney,
} from "@/features/journeys/services/unifiedJourneyService";
import { localNotificationStorage } from "@/lib/storage/localNotificationStorage";
import type { ApiResult } from "@/types/api";
import type { Journey, JourneyLeg } from "@/types/journey";

interface UnifiedBuilderBodyProps {
  initialJourney: Journey | null;
  onSaveJourney: (
    journey: Journey,
    isUpdate: boolean
  ) => Promise<ApiResult<Journey>>;
}

function createDemoLegs(): JourneyLeg[] {
  return [
    {
      id: "demo-unified-leg-1",
      trainNumber: "12345",
      trainName: "Demo Express",
      departureStation: "Patna Junction",
      arrivalStation: "Prayagraj Junction",
      departureTime: "04:10",
      arrivalTime: "10:30",
      departureDayOffset: 0,
      arrivalDayOffset: 0,
      estimatedDelayMinutes: 15,
      transferBufferMinutes: 10,
      inputMethod: "DEMO",
      source: "DEMO",
    },
    {
      id: "demo-unified-leg-2",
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
      inputMethod: "DEMO",
      source: "DEMO",
    },
  ];
}

function UnifiedBuilderBody({
  initialJourney,
  onSaveJourney,
}: UnifiedBuilderBodyProps) {
  const router = useRouter();
  const addTrainRef = useRef<HTMLDivElement | null>(null);

  const [name, setName] = useState(initialJourney?.name ?? "");
  const [startStation, setStartStation] = useState(
    initialJourney?.startStation ?? ""
  );
  const [destinationStation, setDestinationStation] = useState(
    initialJourney?.destinationStation ?? ""
  );
  const [travelDate, setTravelDate] = useState(
    initialJourney?.travelDate ?? ""
  );
  const [legs, setLegs] = useState<JourneyLeg[]>(
    initialJourney?.legs ?? []
  );

  const [startEditedManually, setStartEditedManually] = useState(
    Boolean(initialJourney?.startStation)
  );
  const [destEditedManually, setDestEditedManually] = useState(
    Boolean(initialJourney?.destinationStation)
  );
  const [selectedMethod, setSelectedMethod] =
    useState<AddTrainMethod>("SEARCH");
  const [addPanelOpen, setAddPanelOpen] = useState(
    (initialJourney?.legs.length ?? 0) === 0
  );
  const [formError, setFormError] = useState<string | null>(null);

  const analysis = useMemo(() => analyzeUnifiedJourney(legs), [legs]);

  function syncJourneyEndpoints(nextLegs: JourneyLeg[]) {
    if (nextLegs.length === 0) {
      return;
    }
    if (!startEditedManually) {
      setStartStation(nextLegs[0].departureStation);
    }
    if (!destEditedManually) {
      setDestinationStation(nextLegs[nextLegs.length - 1].arrivalStation);
    }
    if (!travelDate && nextLegs[0].journeyDate) {
      setTravelDate(nextLegs[0].journeyDate);
    }
  }

  function handleAddLeg(newLeg: JourneyLeg) {
    const nextLegs = [...legs, newLeg];
    setLegs(nextLegs);
    syncJourneyEndpoints(nextLegs);
    setFormError(null);
    setAddPanelOpen(false);
  }

  function handleUpdateLeg(updated: JourneyLeg) {
    const nextLegs = legs.map((leg) => (leg.id === updated.id ? updated : leg));
    setLegs(nextLegs);
    syncJourneyEndpoints(nextLegs);
    setFormError(null);
  }

  function handleRemoveLeg(legId: string) {
    const nextLegs = legs.filter((leg) => leg.id !== legId);
    setLegs(nextLegs);
    syncJourneyEndpoints(nextLegs);
    if (nextLegs.length === 0) {
      setAddPanelOpen(true);
    }
  }

  function handleBufferChange(legId: string, minutes: number) {
    setLegs((current) =>
      current.map((leg) =>
        leg.id === legId ? { ...leg, transferBufferMinutes: minutes } : leg
      )
    );
  }

  function handleOpenAddAnother() {
    setAddPanelOpen(true);
    addTrainRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function handleLoadDemo() {
    const demoLegs = createDemoLegs();
    setName("Patna to Delhi Winter Demo");
    setStartStation("Patna Junction");
    setDestinationStation("New Delhi");
    setStartEditedManually(false);
    setDestEditedManually(false);
    if (!travelDate) {
      setTravelDate(new Date().toISOString().slice(0, 10));
    }
    setLegs(demoLegs);
    setAddPanelOpen(false);
    setFormError(null);
  }

  function handleReset() {
    setName("");
    setStartStation("");
    setDestinationStation("");
    setTravelDate("");
    setStartEditedManually(false);
    setDestEditedManually(false);
    setLegs([]);
    setAddPanelOpen(true);
    setFormError(null);
  }

  async function handleConfirmSave() {
    if (!name.trim()) {
      setFormError("Enter a journey name in Journey Information above.");
      return;
    }
    if (!startStation.trim() || !destinationStation.trim()) {
      setFormError("Starting station and final destination are required.");
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(travelDate.trim())) {
      setFormError("Select a valid journey date (YYYY-MM-DD).");
      return;
    }
    if (legs.length === 0) {
      setFormError("Add at least one train leg before creating the journey.");
      return;
    }
    if (analysis.hasInvalidConnections) {
      setFormError(
        analysis.validationErrors[0] ??
          "Fix invalid connections between consecutive legs before saving."
      );
      return;
    }

    const saved = finalizeUnifiedJourney({
      name,
      startStation,
      destinationStation,
      travelDate,
      legs,
      existingMeta: initialJourney
        ? { id: initialJourney.id, createdAt: initialJourney.createdAt }
        : undefined,
    });

    const res = await onSaveJourney(saved, initialJourney !== null);
    if (!res.ok) {
      setFormError(
        `${res.error.message} Your journey was not saved remotely. Please retry.`
      );
      return;
    }

    localNotificationStorage.evaluateAndRecord([res.data]);
    router.push(`/journeys/${encodeURIComponent(res.data.id)}`);
  }

  const suggestedNextStation =
    legs.length > 0
      ? legs[legs.length - 1].arrivalStation
      : startStation.trim();

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-ink-muted">
          Combine PNR imports, train search, and manual legs in one itinerary.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" onClick={handleLoadDemo}>
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Load Demo Journey
          </Button>
          <Button variant="ghost" size="sm" onClick={handleReset}>
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset
          </Button>
        </div>
      </div>

      <Card>
        <div className="mb-4">
          <p className="font-mono text-xs font-semibold tracking-widest text-primary uppercase">
            Section A · Journey Information
          </p>
          <h2 className="mt-1 text-lg font-semibold text-ink">
            Overall Route &amp; Date
          </h2>
          <p className="text-xs text-ink-muted">
            Starting station and final destination auto-fill from your first and
            last train legs, and stay editable.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            id="unified-journey-name"
            label="Journey Name"
            placeholder="e.g. Winter Break Home via Prayagraj"
            value={name}
            required
            onChange={(event) => {
              setName(event.target.value);
              setFormError(null);
            }}
          />
          <Input
            id="unified-journey-date"
            label="Journey Date"
            type="date"
            value={travelDate}
            required
            onChange={(event) => {
              setTravelDate(event.target.value);
              setFormError(null);
            }}
          />
          <Input
            id="unified-start-station"
            label="Starting Station"
            placeholder="Auto-fills from Leg 1"
            value={startStation}
            required
            onChange={(event) => {
              setStartEditedManually(true);
              setStartStation(event.target.value);
              setFormError(null);
            }}
          />
          <Input
            id="unified-destination-station"
            label="Final Destination"
            placeholder="Auto-fills from final leg"
            value={destinationStation}
            required
            onChange={(event) => {
              setDestEditedManually(true);
              setDestinationStation(event.target.value);
              setFormError(null);
            }}
          />
        </div>
      </Card>

      <div ref={addTrainRef} className="scroll-mt-24">
        <Card className="border-border-strong bg-surface/95">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-mono text-xs font-semibold tracking-widest text-primary uppercase">
                Section B · Add Your Train
              </p>
              <h2 className="mt-1 text-lg font-semibold text-ink">
                {legs.length === 0
                  ? "Add your train"
                  : `Add train leg ${legs.length + 1}`}
              </h2>
            </div>
            {legs.length > 0 ? (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setAddPanelOpen((open) => !open)}
              >
                {addPanelOpen ? "Hide Input" : "Show Input"}
              </Button>
            ) : null}
          </div>

          {addPanelOpen ? (
            <div className="flex flex-col gap-4">
              <AddTrainMethodSelector
                selected={selectedMethod}
                onSelect={setSelectedMethod}
              />

              {selectedMethod === "PNR" ? (
                <PnrLegPanel
                  defaultJourneyDate={travelDate}
                  nextLegSequence={legs.length + 1}
                  onAddLeg={handleAddLeg}
                />
              ) : selectedMethod === "SEARCH" ? (
                <TrainSearchLegPanel
                  defaultJourneyDate={travelDate}
                  suggestedBoardingStation={suggestedNextStation}
                  nextLegSequence={legs.length + 1}
                  onAddLeg={handleAddLeg}
                />
              ) : (
                <ManualLegPanel
                  defaultJourneyDate={travelDate}
                  suggestedDepartureStation={suggestedNextStation}
                  nextLegSequence={legs.length + 1}
                  onSaveLeg={handleAddLeg}
                />
              )}
            </div>
          ) : (
            <p className="text-xs text-ink-muted">
              Click &ldquo;Show Input&rdquo; or &ldquo;Add Another Train&rdquo;
              below to add another connecting leg via PNR, train search, or
              manual entry.
            </p>
          )}
        </Card>
      </div>

      <JourneyTimelineSection
        analysis={analysis}
        defaultJourneyDate={travelDate}
        onUpdateLeg={handleUpdateLeg}
        onRemoveLeg={handleRemoveLeg}
        onBufferChange={handleBufferChange}
        onAddAnotherTrain={handleOpenAddAnother}
      />

      <JourneyReviewSection
        journeyName={name}
        startStation={startStation}
        destinationStation={destinationStation}
        travelDate={travelDate}
        analysis={analysis}
        isEditing={initialJourney !== null}
        formError={formError}
        onConfirmSave={handleConfirmSave}
      />
    </div>
  );
}

export function UnifiedCreateJourneyClient() {
  const searchParams = useSearchParams();
  const editId = searchParams.get("edit");
  const { journeys, saveJourney } = useLocalJourneys();

  const initialJourney = editId
    ? (journeys.find((item) => item.id === editId) ?? null)
    : null;

  const key = initialJourney
    ? `edit-${initialJourney.id}-${initialJourney.updatedAt}`
    : editId
      ? `missing-${editId}`
      : "create-new";

  return (
    <UnifiedBuilderBody
      key={key}
      initialJourney={initialJourney}
      onSaveJourney={saveJourney}
    />
  );
}
