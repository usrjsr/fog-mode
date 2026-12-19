import type { DataSource, RiskLevel } from "@/types/risk";

export interface WorkflowStep {
  number: string;
  title: string;
  description: string;
  icon: "route" | "calculator" | "sliders" | "bell";
}

export interface FeatureItem {
  title: string;
  description: string;
  icon: "layers" | "shield" | "activity" | "fileText" | "compass" | "cloud";
}

export interface ExampleLeg {
  id: string;
  legLabel: string;
  trainNumber: string;
  trainName: string;
  fromStation: string;
  toStation: string;
  departureTime: string;
  arrivalTime: string;
  delayMinutes: number;
  note: string;
}

export interface ExampleJourneySummary {
  title: string;
  routeLabel: string;
  connectingStation: string;
  source: DataSource;
  legs: readonly ExampleLeg[];
  connectionGapMinutes: number;
  estimatedDelayMinutes: number;
  transferBufferMinutes: number;
  remainingMarginMinutes: number;
  riskLevel: RiskLevel;
  explanation: string;
  recommendation: string;
}

export const WORKFLOW_STEPS: readonly WorkflowStep[] = [
  {
    number: "01",
    title: "Plan Your Multi-Leg Route",
    description:
      "Add each train leg with scheduled arrival, departure, and expected platform transfer time.",
    icon: "route",
  },
  {
    number: "02",
    title: "Compute Connection Margin",
    description:
      "A deterministic risk engine subtracts projected delay and transfer buffer from the scheduled gap.",
    icon: "calculator",
  },
  {
    number: "03",
    title: "Stress-Test Fog Delays",
    description:
      "Simulate escalating winter fog delays instantly to see when a safe transfer turns risky.",
    icon: "sliders",
  },
  {
    number: "04",
    title: "Act Before You Miss It",
    description:
      "Review risk explanations, track manual delay reports, and stay ready with backup options.",
    icon: "bell",
  },
] as const;

export const KEY_FEATURES: readonly FeatureItem[] = [
  {
    title: "Multi-Leg Journey Planner",
    description:
      "Model complex connecting itineraries with strict station-chain, time, and overnight validation.",
    icon: "layers",
  },
  {
    title: "Pure Connection Risk Engine",
    description:
      "Deterministic TypeScript calculations produce transparent margins, scores, and readable explanations.",
    icon: "shield",
  },
  {
    title: "Interactive Delay Simulator",
    description:
      "Adjust delay and transfer buffer locally with zero latency to understand your safety margin.",
    icon: "activity",
  },
  {
    title: "Honest Delay Reporting",
    description:
      "Log manual passenger reports with clear source labels and confidence indicators when live feeds are unavailable.",
    icon: "fileText",
  },
  {
    title: "Alternative Connections",
    description:
      "Built on a provider abstraction so verified railway schedules can plug in without changing the interface.",
    icon: "compass",
  },
  {
    title: "Optional AWS Backend",
    description:
      "Designed for AWS Lambda, API Gateway, and DynamoDB while running cleanly in local mode at zero cost.",
    icon: "cloud",
  },
] as const;

export const EXAMPLE_JOURNEY: ExampleJourneySummary = {
  title: "Patna to Delhi via Prayagraj",
  routeLabel: "Patna Junction → Prayagraj Junction → New Delhi",
  connectingStation: "Prayagraj Junction",
  source: "DEMO",
  legs: [
    {
      id: "demo-leg-1",
      legLabel: "Leg 1",
      trainNumber: "12345",
      trainName: "Demo Express",
      fromStation: "Patna Junction",
      toStation: "Prayagraj Junction",
      departureTime: "04:10",
      arrivalTime: "10:30",
      delayMinutes: 15,
      note: "Simulated winter fog delay: +15 min",
    },
    {
      id: "demo-leg-2",
      legLabel: "Leg 2",
      trainNumber: "54321",
      trainName: "Demo Express",
      fromStation: "Prayagraj Junction",
      toStation: "New Delhi",
      departureTime: "11:00",
      arrivalTime: "18:45",
      delayMinutes: 0,
      note: "Scheduled connecting departure",
    },
  ],
  connectionGapMinutes: 30,
  estimatedDelayMinutes: 15,
  transferBufferMinutes: 10,
  remainingMarginMinutes: 5,
  riskLevel: "HIGH",
  explanation:
    "Scheduled gap is 30 minutes. Subtracting 15 minutes of simulated delay and 10 minutes of platform transfer buffer leaves only 5 minutes.",
  recommendation:
    "Prepare for a tight transfer at Prayagraj Junction and review backup trains in case the first leg slips another 6 minutes.",
};
