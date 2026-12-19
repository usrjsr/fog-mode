import { PageContainer } from "@/components/layout/PageContainer";
import { Card } from "@/components/shared/Card";
import { RiskIndicator } from "@/components/shared/RiskIndicator";
import { SectionHeader } from "@/components/shared/SectionHeader";
import { RISK_BANDS } from "@/lib/config/risk";

export function RiskExplanationSection() {
  return (
    <section
      id="risk-model"
      className="border-b border-border-subtle bg-surface py-14 sm:py-16"
    >
      <PageContainer>
        <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
          <div className="flex flex-col gap-5 lg:col-span-5">
            <SectionHeader
              eyebrow="Connection Risk Model"
              title="Simple, auditable math — never guesswork."
              description="Every classification comes from a pure TypeScript risk engine using centralized, configurable thresholds."
            />

            <Card className="bg-slate-50">
              <p className="font-mono text-[11px] font-bold tracking-widest text-ink-muted uppercase">
                Core Formulas
              </p>
              <div className="mt-3 flex flex-col gap-2.5 font-mono text-xs leading-6 text-ink">
                <div className="rounded-lg border border-border-subtle bg-surface px-3.5 py-2">
                  <span className="font-bold text-primary">Gap</span> = Next Departure − Previous Arrival
                </div>
                <div className="rounded-lg border border-border-subtle bg-surface px-3.5 py-2">
                  <span className="font-bold text-primary">Margin</span> = Gap − Delay − Transfer Buffer
                </div>
              </div>
              <p className="mt-3 text-xs leading-5 text-ink-muted">
                Thresholds shown here are application-defined heuristics for
                decision support, not official Indian Railways safety standards.
              </p>
            </Card>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
            {RISK_BANDS.map((band) => (
              <Card key={band.level} className="flex flex-col gap-3">
                <div className="flex items-center justify-between gap-3">
                  <RiskIndicator level={band.level} />
                  <span className="font-mono text-xs font-semibold tabular-nums text-ink-muted">
                    {band.rangeLabel}
                  </span>
                </div>
                <p className="text-xs leading-5 text-ink-muted">
                  {band.summary}
                </p>
              </Card>
            ))}
          </div>
        </div>
      </PageContainer>
    </section>
  );
}
