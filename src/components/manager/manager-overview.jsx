"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Banknote,
  CalendarCheck,
  CalendarClock,
  ChartNoAxesCombined,
  ClipboardList,
  CreditCard,
  RefreshCw,
  Utensils,
} from "lucide-react";
import { apiRequest } from "@/lib/api-client";

const unavailableMetrics = [
  { label: "Total Booking Requests", icon: ClipboardList },
  { label: "Confirmed Bookings", icon: CalendarCheck },
  { label: "Completed Events", icon: CalendarClock },
  { label: "Total Revenue", icon: Banknote },
  { label: "Completed Events Awaiting Payment", icon: CreditCard },
  { label: "Total Revenue Received", icon: Banknote },
  { label: "Successful Transactions", icon: CreditCard },
];

function MetricCard({ label, icon: Icon, children, detail }) {
  return (
    <article className="rounded-2xl border border-border/80 bg-card p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium leading-5 text-muted-foreground">{label}</p>
        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-muted text-primary">
          <Icon size={17} aria-hidden="true" />
        </span>
      </div>
      <div className="mt-4 text-2xl font-semibold tracking-tight text-foreground">
        {children}
      </div>
      <p className="mt-1 text-xs leading-5 text-muted-foreground">{detail}</p>
    </article>
  );
}

function AnalyticsUnavailable({ title, icon: Icon }) {
  return (
    <section className="rounded-2xl border border-border/80 bg-card p-6 shadow-sm">
      <div className="flex items-center gap-3">
        <span className="flex size-10 items-center justify-center rounded-xl bg-muted text-primary">
          <Icon size={18} aria-hidden="true" />
        </span>
        <h2 className="text-base font-semibold text-foreground">{title}</h2>
      </div>
      <div className="mt-6 flex min-h-36 flex-col items-center justify-center rounded-xl border border-dashed border-border px-5 text-center">
        <p className="text-sm font-medium text-foreground">Analytics unavailable</p>
        <p className="mt-1 max-w-md text-xs leading-5 text-muted-foreground">
          The API currently has no booking, payment, or revenue records to chart.
          No sample values are shown.
        </p>
      </div>
    </section>
  );
}

export default function ManagerOverview() {
  const [retry, setRetry] = useState(0);
  const [packageState, setPackageState] = useState({
    status: "loading",
    count: null,
    error: "",
  });

  useEffect(() => {
    const controller = new AbortController();

    async function loadPackageCount() {
      try {
        const result = await apiRequest("/packages/mine?page=1&limit=1", {
          signal: controller.signal,
          authenticated: true,
        });
        const count = result?.pagination?.totalCount;
        if (!Number.isInteger(count) || count < 0) {
          throw new Error("The API returned an invalid package count.");
        }
        setPackageState({ status: "success", count, error: "" });
      } catch (error) {
        if (error?.name === "AbortError") return;
        setPackageState({
          status: "error",
          count: null,
          error: error.message,
        });
      }
    }

    loadPackageCount();
    return () => controller.abort();
  }, [retry]);

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-primary">
            Catering Manager
          </p>
          <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            Overview
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-base">
            Your live package count is connected. Booking and payment analytics will
            appear when those records are supported by the backend.
          </p>
        </div>
        <Link
          href="/dashboard/manager/packages"
          className="inline-flex min-h-10 items-center justify-center gap-2 self-start rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/85 sm:self-auto"
        >
          Manage packages
          <ArrowUpRight size={16} aria-hidden="true" />
        </Link>
      </div>

      {packageState.status === "error" && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 p-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div>
            <p className="text-sm font-semibold text-foreground">
              Package analytics couldn&apos;t load
            </p>
            <p className="mt-1 text-sm text-muted-foreground">{packageState.error}</p>
          </div>
          <button
            type="button"
            onClick={() => {
              setPackageState({ status: "loading", count: null, error: "" });
              setRetry((current) => current + 1);
            }}
            className="inline-flex min-h-9 shrink-0 items-center justify-center gap-2 rounded-lg border border-border bg-card px-3 text-sm font-medium text-foreground hover:bg-muted"
          >
            <RefreshCw size={15} aria-hidden="true" />
            Retry
          </button>
        </div>
      )}

      <section aria-label="Manager dashboard metrics">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <MetricCard
            label="Total Catering Packages"
            icon={Utensils}
            detail={
              packageState.status === "success"
                ? "Count returned by your manager package API."
                : packageState.status === "error"
                  ? "Unable to load from the API."
                  : "Loading live package count…"
            }
          >
            {packageState.status === "loading" ? (
              <span className="block h-8 w-16 animate-pulse rounded bg-muted" />
            ) : packageState.status === "success" ? (
              packageState.count.toLocaleString("en-BD")
            ) : (
              "—"
            )}
          </MetricCard>

          {unavailableMetrics.map(({ label, icon }) => (
            <MetricCard
              key={label}
              label={label}
              icon={icon}
              detail="Not provided by the current API."
            >
              <span className="text-base font-medium text-muted-foreground">
                Unavailable
              </span>
            </MetricCard>
          ))}
        </div>
      </section>

      <div className="grid gap-5 xl:grid-cols-2">
        <AnalyticsUnavailable
          title="Monthly revenue"
          icon={ChartNoAxesCombined}
        />
        <AnalyticsUnavailable
          title="Booking status distribution"
          icon={ClipboardList}
        />
      </div>

      <div className="rounded-2xl border border-amber-900/10 bg-accent/25 p-4 text-sm leading-6 text-foreground">
        Booking, event, payment, and revenue workflows are not currently exposed by
        the Express API. This dashboard does not estimate or fabricate those values.
      </div>
    </div>
  );
}
