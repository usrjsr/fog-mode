import type { Metadata } from "next";
import { PageContainer } from "@/components/layout/PageContainer";
import { Badge } from "@/components/shared/Badge";
import { DashboardClient } from "@/components/dashboard/DashboardClient";
import { APP_CONFIG } from "@/lib/config/app";

export const metadata: Metadata = {
  title: `Dashboard — ${APP_CONFIG.name}`,
  description:
    "Monitor saved multi-leg railway journeys, connection margins, and risk distribution.",
};

export default function DashboardPage() {
  return (
    <section className="py-10 sm:py-14">
      <PageContainer>
        <div className="mb-8 flex flex-col gap-3 border-b border-border-subtle pb-8 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <p className="font-mono text-xs font-semibold tracking-widest text-primary uppercase">
              Operations Dashboard
            </p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
              Saved journeys &amp; connection risk
            </h1>
            <p className="mt-2 text-sm leading-6 text-ink-muted sm:text-base">
              Track safe, at-risk, and critical transfers across your multi-leg
              railway itineraries.
            </p>
          </div>
          <Badge variant="neutral" className="w-fit shrink-0">
            Local Storage Mode
          </Badge>
        </div>

        <DashboardClient />
      </PageContainer>
    </section>
  );
}
