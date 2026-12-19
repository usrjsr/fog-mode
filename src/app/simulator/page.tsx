import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeft } from "lucide-react";
import { PageContainer } from "@/components/layout/PageContainer";
import { Badge } from "@/components/shared/Badge";
import { Card } from "@/components/shared/Card";
import { DelaySimulatorClient } from "@/features/simulator/components/DelaySimulatorClient";
import { APP_CONFIG } from "@/lib/config/app";

export const metadata: Metadata = {
  title: `Delay Simulator — ${APP_CONFIG.name}`,
  description:
    "Simulate winter fog train delays and platform transfer buffers locally using the deterministic Connection Risk Engine.",
};

export default function SimulatorPage() {
  return (
    <section className="py-10 sm:py-14">
      <PageContainer>
        <div className="mb-8 flex flex-col gap-4 border-b border-border-subtle pb-8">
          <Link
            href="/dashboard"
            className="inline-flex w-fit items-center gap-1.5 text-sm font-medium text-ink-muted transition-colors hover:text-ink"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to dashboard
          </Link>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <p className="font-mono text-xs font-semibold tracking-widest text-primary uppercase">
                Delay Simulator
              </p>
              <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
                Stress-test your railway connection
              </h1>
              <p className="mt-2 text-sm leading-6 text-ink-muted sm:text-base">
                Slide incoming train delay or adjust platform transfer buffer to
                see your remaining margin and risk classification update
                instantly — no server requests required.
              </p>
            </div>
            <Badge variant="primary" className="w-fit shrink-0">
              Local Real-Time Engine
            </Badge>
          </div>
        </div>

        <Suspense
          fallback={
            <Card className="p-8 text-sm text-ink-muted">
              Loading delay simulator...
            </Card>
          }
        >
          <DelaySimulatorClient />
        </Suspense>
      </PageContainer>
    </section>
  );
}
