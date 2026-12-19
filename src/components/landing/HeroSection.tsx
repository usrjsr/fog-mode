import {
  ArrowRight,
  Clock,
  PenLine,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Ticket,
  TrainFront,
} from "lucide-react";
import Link from "next/link";
import { PageContainer } from "@/components/layout/PageContainer";
import { Badge } from "@/components/shared/Badge";
import { ButtonLink } from "@/components/shared/Button";
import { RiskIndicator } from "@/components/shared/RiskIndicator";
import { EXAMPLE_JOURNEY } from "@/data/demo/landing";

export function HeroSection() {
  const [firstLeg, secondLeg] = EXAMPLE_JOURNEY.legs;

  return (
    <section className="border-b border-border-subtle bg-gradient-to-b from-navy via-[#173f6b] to-[#1d4ed8] text-white">
      <PageContainer className="py-10 sm:py-14 lg:py-16">
        <div className="grid items-start gap-8 lg:grid-cols-12">
          <div className="flex flex-col gap-5 lg:col-span-7">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-md bg-white/15 px-2.5 py-1 text-xs font-semibold text-white">
                <TrainFront className="h-3.5 w-3.5" aria-hidden="true" />
                Indian Railways Fog &amp; Connection Assistant
              </span>
              <span className="inline-flex items-center rounded-md bg-amber-400/20 px-2.5 py-1 text-xs font-medium text-amber-100">
                PNR + General Ticket Supported
              </span>
            </div>

            <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-5xl lg:leading-[1.12]">
              Don&apos;t Let a Delay Derail Your Journey.
            </h1>

            <p className="max-w-xl text-sm leading-6 text-slate-100 sm:text-base sm:leading-7">
              Plan smarter railway connections, understand delay risks and stay
              one step ahead of missed trains — whether you have a 10-digit PNR
              or an unreserved general ticket.
            </p>

            <div className="grid grid-cols-1 gap-2.5 pt-1 sm:grid-cols-3">
              <Link
                href="/journeys/new"
                className="flex items-center gap-2.5 rounded-lg border border-white/20 bg-white/10 px-3.5 py-2.5 text-left transition-colors hover:bg-white/20"
              >
                <Ticket className="h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
                <span>
                  <span className="block text-xs font-semibold text-white">
                    Import PNR
                  </span>
                  <span className="block text-[11px] text-slate-200">
                    Reserved ticket
                  </span>
                </span>
              </Link>

              <Link
                href="/journeys/new"
                className="flex items-center gap-2.5 rounded-lg border border-white/20 bg-white/10 px-3.5 py-2.5 text-left transition-colors hover:bg-white/20"
              >
                <Search className="h-4 w-4 shrink-0 text-sky-200" aria-hidden="true" />
                <span>
                  <span className="block text-xs font-semibold text-white">
                    Train Search
                  </span>
                  <span className="block text-[11px] text-slate-200">
                    No PNR needed
                  </span>
                </span>
              </Link>

              <Link
                href="/simulator"
                className="flex items-center gap-2.5 rounded-lg border border-white/20 bg-white/10 px-3.5 py-2.5 text-left transition-colors hover:bg-white/20"
              >
                <SlidersHorizontal
                  className="h-4 w-4 shrink-0 text-emerald-300"
                  aria-hidden="true"
                />
                <span>
                  <span className="block text-xs font-semibold text-white">
                    Delay Simulator
                  </span>
                  <span className="block text-[11px] text-slate-200">
                    Test fog impact
                  </span>
                </span>
              </Link>
            </div>

            <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center">
              <ButtonLink href="/journeys/new" variant="accent" size="lg">
                Create Journey
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </ButtonLink>
              <ButtonLink
                href="/dashboard"
                variant="secondary"
                size="lg"
                className="border-white/25 bg-white text-navy hover:bg-slate-100"
              >
                Open Dashboard
              </ButtonLink>
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-slate-200">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
                Deterministic margin math
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                Platform transfer buffer aware
              </span>
              <span className="inline-flex items-center gap-1.5">
                <PenLine className="h-3.5 w-3.5 text-sky-200" aria-hidden="true" />
                Works offline with manual entry
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-surface p-5 text-ink shadow-lg lg:col-span-5">
            <div className="flex items-start justify-between gap-3 border-b border-border-subtle pb-3.5">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="demo">Demo Sample</Badge>
                  <span className="font-mono text-[11px] text-ink-muted">
                    2-Leg Connection
                  </span>
                </div>
                <p className="mt-1.5 text-base font-bold text-ink">
                  {EXAMPLE_JOURNEY.title}
                </p>
              </div>
              <RiskIndicator level={EXAMPLE_JOURNEY.riskLevel} />
            </div>

            <div className="mt-4 flex flex-col gap-3">
              <div className="rounded-lg border border-border-subtle bg-slate-50 p-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono font-semibold text-primary">
                    {firstLeg.trainNumber} · {firstLeg.trainName}
                  </span>
                  <span className="rounded bg-amber-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-amber-800">
                    +{firstLeg.delayMinutes}m delay
                  </span>
                </div>
                <div className="mt-2 flex items-center justify-between gap-2 text-xs">
                  <div>
                    <p className="font-semibold text-ink">{firstLeg.fromStation}</p>
                    <p className="font-mono text-ink-muted">Dep {firstLeg.departureTime}</p>
                  </div>
                  <ArrowRight className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
                  <div className="text-right">
                    <p className="font-semibold text-ink">{firstLeg.toStation}</p>
                    <p className="font-mono text-ink-muted">Arr {firstLeg.arrivalTime}</p>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between rounded-lg border border-orange-200 bg-orange-50 px-3 py-2 text-xs">
                <span className="font-semibold text-orange-900">
                  Transfer at {EXAMPLE_JOURNEY.connectingStation}
                </span>
                <span className="font-mono font-semibold text-orange-800">
                  {EXAMPLE_JOURNEY.transferBufferMinutes}m walk buffer
                </span>
              </div>

              <div className="rounded-lg border border-border-subtle bg-slate-50 p-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono font-semibold text-primary">
                    {secondLeg.trainNumber} · {secondLeg.trainName}
                  </span>
                  <span className="rounded bg-emerald-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-emerald-800">
                    On time
                  </span>
                </div>
                <div className="mt-2 flex items-center justify-between gap-2 text-xs">
                  <div>
                    <p className="font-semibold text-ink">{secondLeg.fromStation}</p>
                    <p className="font-mono text-ink-muted">Dep {secondLeg.departureTime}</p>
                  </div>
                  <ArrowRight className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
                  <div className="text-right">
                    <p className="font-semibold text-ink">{secondLeg.toStation}</p>
                    <p className="font-mono text-ink-muted">Arr {secondLeg.arrivalTime}</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2 border-t border-border-subtle pt-3 text-center">
              <div className="rounded-lg bg-slate-50 py-2">
                <p className="font-mono text-base font-bold tabular-nums text-ink">
                  {EXAMPLE_JOURNEY.connectionGapMinutes}m
                </p>
                <p className="text-[11px] text-ink-muted">Scheduled gap</p>
              </div>
              <div className="rounded-lg bg-amber-50 py-2">
                <p className="font-mono text-base font-bold tabular-nums text-amber-800">
                  {EXAMPLE_JOURNEY.estimatedDelayMinutes}m
                </p>
                <p className="text-[11px] text-amber-700">Fog delay</p>
              </div>
              <div className="rounded-lg bg-orange-50 py-2">
                <p className="font-mono text-base font-bold tabular-nums text-orange-800">
                  {EXAMPLE_JOURNEY.remainingMarginMinutes}m
                </p>
                <p className="text-[11px] text-orange-700">Remaining</p>
              </div>
            </div>
          </div>
        </div>
      </PageContainer>
    </section>
  );
}
