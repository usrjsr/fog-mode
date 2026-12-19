import { BellRing, Calculator, Route, SlidersHorizontal } from "lucide-react";
import { PageContainer } from "@/components/layout/PageContainer";
import { Card } from "@/components/shared/Card";
import { SectionHeader } from "@/components/shared/SectionHeader";
import { WORKFLOW_STEPS } from "@/data/demo/landing";

const STEP_ICONS = {
  route: Route,
  calculator: Calculator,
  sliders: SlidersHorizontal,
  bell: BellRing,
} as const;

export function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
      className="border-b border-border-subtle bg-surface py-14 sm:py-16"
    >
      <PageContainer>
        <SectionHeader
          eyebrow="How Fog Mode Works"
          title="Clarity before you reach the junction."
          description="Fog Mode turns multi-train schedules, incoming delays, and platform transfer times into a clear connection margin."
        />

        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {WORKFLOW_STEPS.map((step) => {
            const Icon = STEP_ICONS[step.icon];
            return (
              <Card
                key={step.number}
                className="flex flex-col gap-3.5 bg-slate-50/70 transition-colors hover:border-border-strong"
              >
                <div className="flex items-center justify-between">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-primary">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="font-mono text-xs font-bold text-ink-muted">
                    {step.number}
                  </span>
                </div>
                <div className="flex flex-col gap-1.5">
                  <h3 className="text-sm font-bold text-ink">{step.title}</h3>
                  <p className="text-xs leading-5 text-ink-muted">
                    {step.description}
                  </p>
                </div>
              </Card>
            );
          })}
        </div>
      </PageContainer>
    </section>
  );
}
