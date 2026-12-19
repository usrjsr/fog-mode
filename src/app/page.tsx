import { ExampleJourneySection } from "@/components/landing/ExampleJourneySection";
import { FeaturesSection } from "@/components/landing/FeaturesSection";
import { HeroSection } from "@/components/landing/HeroSection";
import { HowItWorksSection } from "@/components/landing/HowItWorksSection";
import { RiskExplanationSection } from "@/components/landing/RiskExplanationSection";

export default function HomePage() {
  return (
    <>
      <HeroSection />
      <HowItWorksSection />
      <FeaturesSection />
      <RiskExplanationSection />
      <ExampleJourneySection />
    </>
  );
}
