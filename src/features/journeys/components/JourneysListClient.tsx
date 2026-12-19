"use client";

import { useMemo, useState } from "react";
import { Plus, Route, Sparkles } from "lucide-react";
import { Button, ButtonLink } from "@/components/shared/Button";
import { EmptyState } from "@/components/shared/EmptyState";
import { Input } from "@/components/shared/Input";
import { Modal } from "@/components/shared/Modal";
import { Select, type SelectOption } from "@/components/shared/Select";
import { JourneyCard } from "@/features/journeys/components/JourneyCard";
import { useLocalJourneys } from "@/features/journeys/hooks/useLocalJourneys";
import { enrichJourneyWithRisk } from "@/features/journeys/services/journeySummary";
import type { RiskLevel } from "@/types/risk";

type RiskFilter = "ALL" | RiskLevel;

const RISK_FILTER_OPTIONS: readonly SelectOption[] = [
  { value: "ALL", label: "All risk levels" },
  { value: "SAFE", label: "Safe" },
  { value: "MODERATE", label: "Moderate" },
  { value: "HIGH", label: "High Risk" },
  { value: "CRITICAL", label: "Critical" },
] as const;

function parseRiskFilter(value: string): RiskFilter {
  if (
    value === "SAFE" ||
    value === "MODERATE" ||
    value === "HIGH" ||
    value === "CRITICAL"
  ) {
    return value;
  }
  return "ALL";
}

export function JourneysListClient() {
  const { mode, journeys, error, deleteJourney, loadDemoJourneys, refreshJourneys } =
    useLocalJourneys();
  const [searchQuery, setSearchQuery] = useState("");
  const [riskFilter, setRiskFilter] = useState<RiskFilter>("ALL");
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{
    id: string;
    name: string;
  } | null>(null);

  const enriched = useMemo(
    () => journeys.map(enrichJourneyWithRisk),
    [journeys]
  );

  const filtered = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return enriched.filter((item) => {
      const matchesRisk =
        riskFilter === "ALL" ||
        item.evaluation?.overallRiskLevel === riskFilter;

      if (!matchesRisk) {
        return false;
      }

      if (!query) {
        return true;
      }

      const haystack = [
        item.journey.name,
        item.journey.startStation,
        item.journey.destinationStation,
        ...item.journey.legs.flatMap((leg) => [
          leg.trainNumber,
          leg.trainName,
          leg.departureStation,
          leg.arrivalStation,
        ]),
      ]
        .join(" ")
        .toLowerCase();

      return haystack.includes(query);
    });
  }, [enriched, riskFilter, searchQuery]);

  async function confirmDelete() {
    if (!deleteTarget) {
      return;
    }
    setDeleteError(null);
    const res = await deleteJourney(deleteTarget.id);
    if (!res.ok) {
      setDeleteError(
        `${res.error.message} Unable to delete "${deleteTarget.name}". Please retry.`
      );
    }
    setDeleteTarget(null);
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-4 rounded-xl border border-border-subtle bg-surface/80 p-4 sm:grid-cols-12 sm:items-end">
        <div className="sm:col-span-6">
          <Input
            id="journeys-search"
            label="Search Journeys"
            placeholder="Station, journey name, or train number"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
          />
        </div>
        <div className="sm:col-span-3">
          <Select
            id="journeys-risk-filter"
            label="Risk Filter"
            options={RISK_FILTER_OPTIONS}
            value={riskFilter}
            onChange={(event) =>
              setRiskFilter(parseRiskFilter(event.target.value))
            }
          />
        </div>
        <div className="flex gap-2 sm:col-span-3 sm:justify-end">
          <ButtonLink href="/journeys/new" className="w-full sm:w-auto">
            <Plus className="h-4 w-4" aria-hidden="true" />
            New Journey
          </ButtonLink>
        </div>
      </div>

      {error || deleteError ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-risk-critical/50 bg-risk-critical/10 p-4 text-xs text-red-800">
          <span role="alert">{error ?? deleteError}</span>
          <Button variant="secondary" size="sm" onClick={refreshJourneys}>
            Retry
          </Button>
        </div>
      ) : null}

      {journeys.length === 0 ? (
        <EmptyState
          icon={<Route className="h-5 w-5" aria-hidden="true" />}
          title="No journeys saved yet"
          description="Create a multi-leg railway itinerary or load sample demonstration journeys to inspect risk assessments."
          action={
            <div className="flex flex-wrap items-center justify-center gap-2">
              <ButtonLink href="/journeys/new" size="sm">
                <Plus className="h-4 w-4" aria-hidden="true" />
                Plan Journey
              </ButtonLink>
              {mode === "local" ? (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={loadDemoJourneys}
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  Load Demo Journeys
                </Button>
              ) : null}
            </div>
          }
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Route className="h-5 w-5" aria-hidden="true" />}
          title="No matching journeys"
          description="Adjust your search query or risk level filter to view saved journeys."
          action={
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setSearchQuery("");
                setRiskFilter("ALL");
              }}
            >
              Clear Filters
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {filtered.map((item) => (
            <JourneyCard
              key={item.journey.id}
              item={item}
              onDeleteRequest={(id, name) => setDeleteTarget({ id, name })}
            />
          ))}
        </div>
      )}

      <Modal
        open={deleteTarget !== null}
        title="Delete saved journey?"
        description={
          deleteTarget
            ? `This removes "${deleteTarget.name}" from your local storage.`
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
