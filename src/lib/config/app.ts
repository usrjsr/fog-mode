export interface NavigationItem {
  label: string;
  href: string;
}

export const APP_CONFIG = {
  name: process.env.NEXT_PUBLIC_APP_NAME ?? "Fog Mode",
  tagline: "Railway connection risk intelligence",
  description:
    "Plan multi-leg railway journeys, calculate connection margins, and prepare for winter fog delays before they derail your trip.",
  eventLabel: "Winter Hacks · Bharat Builds Tour",
  dataNotice:
    "Risk bands are application-defined heuristics, not official railway safety standards. Third-party live feeds are unofficial and sample schedules are demonstration data.",
} as const;

export const LANDING_NAVIGATION: readonly NavigationItem[] = [
  { label: "Create Journey", href: "/journeys/new" },
  { label: "Dashboard", href: "/dashboard" },
  { label: "Journeys", href: "/journeys" },
  { label: "Simulator", href: "/simulator" },
  { label: "Reports", href: "/reports" },
] as const;
