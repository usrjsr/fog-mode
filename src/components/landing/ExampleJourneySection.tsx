import { ArrowRight, Info, TrainFront } from "lucide-react";
import { PageContainer } from "@/components/layout/PageContainer";
import { Badge } from "@/components/shared/Badge";
import { Card } from "@/components/shared/Card";
import { RiskIndicator } from "@/components/shared/RiskIndicator";
import { SectionHeader } from "@/components/shared/SectionHeader";
import { EXAMPLE_JOURNEY } from "@/data/demo/landing";

export function ExampleJourneySection() {
  return (
    <section
      id="example-journey"
      className="border-b border-border-subtle py-14 sm:py-16"
    >
      <PageContainer>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <SectionHeader
            eyebrow="Example Journey"
            title={EXAMPLE_JOURNEY.title}
            description="See how a 15-minute winter fog delay turns a 30-minute scheduled gap into a tight high-risk transfer."
          />
          <Badge variant="demo" className="w-fit shrink-0">
            <Info className="h-3.5 w-3.5" aria-hidden="true" />
            Demonstration Sample Data
          </Badge>
        </div>

        <Card className="mt-8 p-6 sm:p-8">
          <div className="flex flex-col gap-4 border-b border-border-subtle pb-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-semibold text-ink">
                {EXAMPLE_JOURNEY.routeLabel}
              </p>
              <p className="mt-1 font-mono text-xs text-ink-muted">
                Connecting station: {EXAMPLE_JOURNEY.connectingStation}
              </p>
            </div>
            <RiskIndicator level={EXAMPLE_JOURNEY.riskLevel} />
          </div>

          <div className="mt-6 grid gap-4 md:grid-cols-[1fr_auto_1fr] md:items-center">
            {EXAMPLE_JOURNEY.legs.map((leg, index) => (
              <div key={leg.id} className="contents">
                <div className="rounded-xl border border-border-subtle bg-slate-50 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-primary uppercase">
                      <TrainFront className="h-3.5 w-3.5" aria-hidden="true" />
                      {leg.legLabel}
                    </span>
                    <span className="font-mono text-xs text-ink-muted">
                      {leg.trainName} {leg.trainNumber}
                    </span>
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-ink">
                        {leg.fromStation}
                      </p>
                      <p className="font-mono text-xs tabular-nums text-ink-muted">
                        Dep {leg.departureTime}
                      </p>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-ink-muted" aria-hidden="true" />
                    <div className="text-right">
                      <p className="text-sm font-semibold text-ink">
                        {leg.toStation}
                      </p>
                      <p className="font-mono text-xs tabular-nums text-ink-muted">
                        Arr {leg.arrivalTime}
                      </p>
                    </div>
                  </div>

                  <p className="mt-3 border-t border-border-subtle pt-2.5 text-xs text-ink-muted">
                    {leg.note}
                  </p>
                </div>

                {index === 0 ? (
                  <div className="flex flex-col items-center justify-center rounded-lg border border-orange-200 bg-orange-50 px-4 py-3 text-center">
                    <span className="font-mono text-xs font-bold tabular-nums text-orange-800">
                      {EXAMPLE_JOURNEY.connectionGapMinutes}m gap
                    </span>
                    <span className="mt-0.5 text-[11px] text-orange-700">
                      {EXAMPLE_JOURNEY.transferBufferMinutes}m transfer
                    </span>
                  </div>
                ) : null}
              </div>
            ))}
          </div>

          <div className="mt-6 grid gap-4 border-t border-border-subtle pt-5 lg:grid-cols-12 lg:items-center">
            <div className="flex flex-wrap items-center gap-2 font-mono text-xs tabular-nums text-ink lg:col-span-5">
              <span className="rounded-md border border-border-subtle bg-slate-50 px-2.5 py-1">
                {EXAMPLE_JOURNEY.connectionGapMinutes}m gap
              </span>
              <span className="text-ink-muted">−</span>
              <span className="rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1 text-amber-800">
                {EXAMPLE_JOURNEY.estimatedDelayMinutes}m delay
              </span>
              <span className="text-ink-muted">−</span>
              <span className="rounded-md border border-border-subtle bg-slate-50 px-2.5 py-1">
                {EXAMPLE_JOURNEY.transferBufferMinutes}m buffer
              </span>
              <span className="text-ink-muted">=</span>
              <span className="rounded-md border border-orange-200 bg-orange-50 px-2.5 py-1 font-bold text-orange-800">
                {EXAMPLE_JOURNEY.remainingMarginMinutes}m
              </span>
            </div>

            <div className="flex flex-col gap-1 lg:col-span-7">
              <p className="text-sm font-semibold text-ink">
                {EXAMPLE_JOURNEY.explanation}
              </p>
              <p className="text-xs leading-5 text-ink-muted">
                {EXAMPLE_JOURNEY.recommendation}
              </p>
            </div>
          </div>

          <p className="mt-4 text-xs text-ink-muted">
            Demo Express 12345 and Demo Express 54321 are fictional sample
            records used strictly to demonstrate connection-margin calculations.
          </p>
        </Card>
      </PageContainer>
    </section>
  );
}
