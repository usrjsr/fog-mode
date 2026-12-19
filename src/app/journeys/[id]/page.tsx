import type { Metadata } from "next";
import { Suspense } from "react";
import { PageContainer } from "@/components/layout/PageContainer";
import { Card } from "@/components/shared/Card";
import { JourneyDetailClient } from "@/features/journeys/components/JourneyDetailClient";
import { APP_CONFIG } from "@/lib/config/app";

export const metadata: Metadata = {
  title: `Journey Details — ${APP_CONFIG.name}`,
  description:
    "Inspect train legs, transfer buffers, and connection risk analysis for a saved journey.",
};

async function JourneyDetailLoader({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <JourneyDetailClient journeyId={decodeURIComponent(id)} />;
}

export default function JourneyDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <section className="py-10 sm:py-14">
      <PageContainer>
        <Suspense
          fallback={
            <Card className="p-8 text-sm text-ink-muted">
              Loading journey details...
            </Card>
          }
        >
          <JourneyDetailLoader params={params} />
        </Suspense>
      </PageContainer>
    </section>
  );
}
