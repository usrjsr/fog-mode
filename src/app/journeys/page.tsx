import type { Metadata } from "next";
import { PageContainer } from "@/components/layout/PageContainer";
import { JourneysListClient } from "@/features/journeys/components/JourneysListClient";
import { APP_CONFIG } from "@/lib/config/app";

export const metadata: Metadata = {
  title: `Saved Journeys — ${APP_CONFIG.name}`,
  description:
    "Search, filter, edit, simulate, and manage your saved multi-leg railway journeys.",
};

export default function JourneysPage() {
  return (
    <section className="py-10 sm:py-14">
      <PageContainer>
        <div className="mb-8 border-b border-border-subtle pb-8">
          <p className="font-mono text-xs font-semibold tracking-widest text-primary uppercase">
            Saved Journeys
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
            All monitored itineraries
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-ink-muted sm:text-base">
            Filter by connection risk level, search by station or train number,
            and jump directly into simulation or editing.
          </p>
        </div>

        <JourneysListClient />
      </PageContainer>
    </section>
  );
}
