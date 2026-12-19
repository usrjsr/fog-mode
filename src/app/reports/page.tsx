import type { Metadata } from "next";
import { PageContainer } from "@/components/layout/PageContainer";
import { Badge } from "@/components/shared/Badge";
import { ReportsClient } from "@/features/reports/components/ReportsClient";
import { APP_CONFIG } from "@/lib/config/app";

export const metadata: Metadata = {
  title: `Delay Reports — ${APP_CONFIG.name}`,
  description:
    "Submit and inspect manual or demonstration delay reports with transparent source labels and confidence levels.",
};

export default function ReportsPage() {
  return (
    <section className="py-10 sm:py-14">
      <PageContainer>
        <div className="mb-8 flex flex-col gap-3 border-b border-border-subtle pb-8 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <p className="font-mono text-xs font-semibold tracking-widest text-primary uppercase">
              Delay Reporting
            </p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
              Manual delay reports
            </h1>
            <p className="mt-2 text-sm leading-6 text-ink-muted sm:text-base">
              When verified live railway feeds are unavailable, log manual
              passenger updates with clear source and confidence labelling.
            </p>
          </div>
          <Badge variant="demo" className="w-fit shrink-0">
            Unverified Crowd / Demo Data
          </Badge>
        </div>

        <ReportsClient />
      </PageContainer>
    </section>
  );
}
