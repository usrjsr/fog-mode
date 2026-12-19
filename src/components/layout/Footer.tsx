import Link from "next/link";
import { TrainFront } from "lucide-react";
import { PageContainer } from "@/components/layout/PageContainer";
import { APP_CONFIG, LANDING_NAVIGATION } from "@/lib/config/app";

export function Footer() {
  return (
    <footer className="border-t border-border-subtle bg-surface">
      <PageContainer className="py-10">
        <div className="grid gap-8 md:grid-cols-3">
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-navy text-white">
                <TrainFront className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="text-base font-bold tracking-tight text-ink">
                {APP_CONFIG.name}
              </span>
            </div>
            <p className="max-w-xs text-sm leading-6 text-ink-muted">
              {APP_CONFIG.description}
            </p>
          </div>

          <div className="flex flex-col gap-2.5">
            <h3 className="text-xs font-bold tracking-wider text-ink uppercase">
              Tools
            </h3>
            <ul className="flex flex-col gap-2">
              {LANDING_NAVIGATION.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="text-sm text-ink-muted transition-colors hover:text-primary"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-col gap-2.5">
            <h3 className="text-xs font-bold tracking-wider text-ink uppercase">
              Data Notice
            </h3>
            <p className="text-sm leading-6 text-ink-muted">
              {APP_CONFIG.dataNotice}
            </p>
            <p className="font-mono text-xs text-ink-muted">
              {APP_CONFIG.eventLabel}
            </p>
          </div>
        </div>

        <div className="mt-8 flex flex-col gap-2 border-t border-border-subtle pt-5 text-xs text-ink-muted sm:flex-row sm:items-center sm:justify-between">
          <span>{APP_CONFIG.name} · Railway Connection Assistant</span>
          <span>Local-first storage · Optional AWS Lambda &amp; DynamoDB</span>
        </div>
      </PageContainer>
    </footer>
  );
}
