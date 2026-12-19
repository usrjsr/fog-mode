import {
  Activity,
  Cloud,
  Compass,
  FileText,
  Layers,
  Shield,
} from "lucide-react";
import { PageContainer } from "@/components/layout/PageContainer";
import { Card } from "@/components/shared/Card";
import { SectionHeader } from "@/components/shared/SectionHeader";
import { KEY_FEATURES } from "@/data/demo/landing";

const FEATURE_ICONS = {
  layers: Layers,
  shield: Shield,
  activity: Activity,
  fileText: FileText,
  compass: Compass,
  cloud: Cloud,
} as const;

export function FeaturesSection() {
  return (
    <section
      id="features"
      className="border-b border-border-subtle py-14 sm:py-16"
    >
      <PageContainer>
        <SectionHeader
          eyebrow="Key Capabilities"
          title="Practical railway tools in one workspace."
          description="Built for reserved PNR holders, unreserved general ticket passengers, and families tracking winter connections."
        />

        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {KEY_FEATURES.map((feature) => {
            const Icon = FEATURE_ICONS[feature.icon];
            return (
              <Card
                key={feature.title}
                className="flex flex-col gap-3 transition-colors hover:border-border-strong"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-border-subtle bg-slate-50 text-primary">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <h3 className="text-sm font-bold text-ink">{feature.title}</h3>
                <p className="text-xs leading-5 text-ink-muted">
                  {feature.description}
                </p>
              </Card>
            );
          })}
        </div>
      </PageContainer>
    </section>
  );
}
