import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeft } from "lucide-react";
import { PageContainer } from "@/components/layout/PageContainer";
import { Badge } from "@/components/shared/Badge";
import { Card } from "@/components/shared/Card";
import { LiveTrainDashboard } from "@/features/tracking/components/LiveTrainDashboard";
import { APP_CONFIG } from "@/lib/config/app";

export const metadata: Metadata = {
  title: `Live Train Status — ${APP_CONFIG.name}`,
  description:
    "View manual-refresh live running status, route timeline, delay, and recalculated connection risk.",
};

export default function LiveTrackPage() {
  return (
    <section className="py-10 sm:py-14">
      <PageContainer>
        <div className="mb-8 flex flex-col gap-4 border-b border-border-subtle pb-8">
          <Link
            href="/track"
            className="inline-flex w-fit items-center gap-1.5 text-sm font-medium text-ink-muted transition-colors hover:text-ink"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Track Your Journey
          </Link>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <p className="font-mono text-xs font-semibold tracking-widest text-primary uppercase">
                Live Train Tracking
              </p>
              <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
                Running status &amp; route timeline
              </h1>
              <p className="mt-2 text-sm leading-6 text-ink-muted sm:text-base">
                Powered by user-initiated Loko API lookups. Refresh manually to
                check delays and recalculate connection margins.
              </p>
            </div>
            <Badge variant="demo" className="w-fit shrink-0">
              No Auto-Polling · Manual Refresh
            </Badge>
          </div>
        </div>

        <Suspense
          fallback={
            <Card className="p-8 text-sm text-ink-muted">
              Loading live tracking dashboard...
            </Card>
          }
        >
          <LiveTrainDashboard />
        </Suspense>
      </PageContainer>
    </section>
  );
}
