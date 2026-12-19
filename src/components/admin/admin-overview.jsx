"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Banknote,
  CalendarCheck,
  ClipboardList,
  CreditCard,
  Package,
  RefreshCw,
  UsersRound,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ApiError, apiRequest } from "@/lib/api-client";

const currencyFormatter = new Intl.NumberFormat("en-BD", {
  style: "currency",
  currency: "BDT",
  maximumFractionDigits: 0,
});

const numberFormatter = new Intl.NumberFormat("en-BD");

const metricIcons = {
  customers: UsersRound,
  managers: UsersRound,
  packages: Package,
  bookings: ClipboardList,
  completed: CalendarCheck,
  revenue: Banknote,
  payments: CreditCard,
};

const statusColors = {
  completed: "var(--color-primary)",
  confirmed: "var(--color-accent)",
  pending: "var(--color-muted-foreground)",
  rejected: "var(--color-destructive)",
  cancelled: "var(--color-border)",
};

const bookingStatusStyles = {
  completed: "bg-primary/10 text-primary",
  confirmed: "bg-accent/35 text-foreground",
  pending: "bg-muted text-muted-foreground",
  rejected: "bg-destructive/10 text-destructive",
  cancelled: "bg-destructive/10 text-destructive",
};

const paymentStatusStyles = {
  paid: "bg-primary/10 text-primary",
  due: "bg-destructive/10 text-destructive",
  not_due: "bg-muted text-muted-foreground",
};

function isNonNegativeNumber(value) {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

function isNonNegativeInteger(value) {
  return Number.isInteger(value) && value >= 0;
}

function isOverviewBooking(booking) {
  return (
    booking !== null &&
    typeof booking === "object" &&
    typeof booking.bookingId === "string" &&
    typeof booking.customerName === "string" &&
    typeof booking.packageName === "string" &&
    typeof booking.eventDate === "string" &&
    isNonNegativeNumber(booking.totalAmount) &&
    typeof booking.bookingStatus === "string" &&
    typeof booking.paymentStatus === "string"
  );
}

function isOverviewPayload(data) {
  return (
    data !== null &&
    typeof data === "object" &&
    isNonNegativeInteger(data.totalCustomers) &&
    isNonNegativeInteger(data.totalManagers) &&
    isNonNegativeInteger(data.totalPackages) &&
    isNonNegativeInteger(data.totalBookings) &&
    isNonNegativeInteger(data.completedEvents) &&
    isNonNegativeNumber(data.totalRevenue) &&
    data.pendingPayments !== null &&
    typeof data.pendingPayments === "object" &&
    isNonNegativeInteger(data.pendingPayments.count) &&
    isNonNegativeNumber(data.pendingPayments.totalAmount) &&
    Array.isArray(data.pendingPayments.bookings) &&
    data.pendingPayments.bookings.every(isOverviewBooking) &&
    Array.isArray(data.bookingStatusDistribution) &&
    data.bookingStatusDistribution.every(
      (item) =>
        item !== null &&
        typeof item === "object" &&
        typeof item.status === "string" &&
        isNonNegativeInteger(item.count),
    ) &&
    Array.isArray(data.monthlyRevenue) &&
    data.monthlyRevenue.length === 12 &&
    data.monthlyRevenue.every(
      (item) =>
        item !== null &&
        typeof item === "object" &&
        /^\d{4}-(0[1-9]|1[0-2])$/.test(item.month) &&
        isNonNegativeNumber(item.revenue),
    ) &&
    Array.isArray(data.recentBookings) &&
    data.recentBookings.every(isOverviewBooking) &&
    Array.isArray(data.popularPackages) &&
    data.popularPackages.every(
      (item) =>
        item !== null &&
        typeof item === "object" &&
        typeof item.packageId === "string" &&
        typeof item.packageName === "string" &&
        typeof item.managerName === "string" &&
        (typeof item.image === "string" || item.image === null) &&
        isNonNegativeNumber(item.totalBookings),
    )
  );
}

function formatCurrency(value) {
  return currencyFormatter.format(value);
}

function formatStatus(value) {
  return value
    .split(/[_-]/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function formatDate(value) {
  const dateValue = value.includes("T") ? value : `${value}T00:00:00Z`;
  return new Intl.DateTimeFormat("en-BD", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(dateValue));
}

function MetricCard({ metric }) {
  const Icon = metricIcons[metric.icon];
  const value = metric.format === "currency"
    ? formatCurrency(metric.value)
    : numberFormatter.format(metric.value);

  return (
    <article className="min-w-0 rounded-2xl border border-border/80 bg-card p-4 shadow-sm sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="min-h-10 text-sm font-medium leading-5 text-muted-foreground">
          {metric.label}
        </p>
        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-muted text-primary">
          <Icon size={17} aria-hidden="true" />
        </span>
      </div>
      <p className="mt-3 truncate text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
        {value}
      </p>
      <p className="mt-1 text-xs leading-5 text-muted-foreground">{metric.detail}</p>
    </article>
  );
}

function PanelHeader({ title, description, icon: Icon, trailing }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="flex min-w-0 items-start gap-3">
        {Icon && (
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-muted text-primary">
            <Icon size={17} aria-hidden="true" />
          </span>
        )}
        <div className="min-w-0">
          <h2 className="text-base font-semibold text-foreground">{title}</h2>
          {description && (
            <p className="mt-1 text-xs leading-5 text-muted-foreground">{description}</p>
          )}
        </div>
      </div>
      {trailing}
    </div>
  );
}

function compactCurrency(value) {
  if (value >= 1000000) {
    return `৳${(value / 1000000).toFixed(1)}m`;
  }
  return `৳${Math.round(value / 1000)}k`;
}

function formatMonth(value) {
  return new Intl.DateTimeFormat("en", {
    month: "short",
    timeZone: "UTC",
  }).format(new Date(`${value}-01T00:00:00Z`));
}

function MonthlyRevenueChart({ data }) {
  if (!data.length || data.every((item) => item.revenue === 0)) {
    return (
      <div className="mt-5 flex min-h-56 items-center justify-center rounded-xl border border-dashed border-border px-5 text-center text-sm text-muted-foreground">
        No revenue received in the last twelve months.
      </div>
    );
  }

  const width = 680;
  const height = 278;
  const plot = { left: 70, top: 18, width: 590, height: 190 };
  const maxRevenue = Math.max(...data.map((item) => item.revenue), 1);
  const axisMaximum = Math.ceil(maxRevenue / 100000) * 100000;
  const baseline = plot.top + plot.height;
  const bandWidth = plot.width / data.length;
  const barWidth = Math.min(46, bandWidth * 0.52);

  return (
    <svg
      role="img"
      aria-label="Monthly revenue bar chart"
      viewBox={`0 0 ${width} ${height}`}
      className="mt-5 h-auto w-full overflow-visible"
    >
      {[0, 1, 2, 3, 4].map((step) => {
        const value = (axisMaximum / 4) * step;
        const y = baseline - (plot.height / 4) * step;
        return (
          <g key={step}>
            <line
              x1={plot.left}
              x2={plot.left + plot.width}
              y1={y}
              y2={y}
              stroke="var(--color-border)"
              strokeDasharray={step === 0 ? undefined : "3 5"}
              strokeOpacity={step === 0 ? 1 : 0.75}
            />
            <text
              x={plot.left - 10}
              y={y + 4}
              textAnchor="end"
              className="fill-muted-foreground text-[11px]"
            >
              {compactCurrency(value)}
            </text>
          </g>
        );
      })}
      {data.map((item, index) => {
        const barHeight = (item.revenue / axisMaximum) * plot.height;
        const x = plot.left + bandWidth * index + (bandWidth - barWidth) / 2;
        const y = baseline - barHeight;

        return (
          <g key={item.month}>
            <rect
              x={x}
              y={y}
              width={barWidth}
              height={barHeight}
              rx="7"
              fill="var(--color-primary)"
              fillOpacity={index === data.length - 1 ? 1 : 0.76}
            >
              <title>
                {`${formatMonth(item.month)} ${item.month.slice(0, 4)}: ${formatCurrency(item.revenue)}`}
              </title>
            </rect>
            <text
              x={plot.left + bandWidth * index + bandWidth / 2}
              y={baseline + 25}
              textAnchor="middle"
              className="fill-muted-foreground text-xs"
            >
              {formatMonth(item.month)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function BookingStatusChart({ data }) {
  const total = data.reduce((sum, item) => sum + item.count, 0);
  if (total === 0) {
    return (
      <div className="mt-4 flex min-h-56 items-center justify-center rounded-xl border border-dashed border-border px-5 text-center text-sm text-muted-foreground">
        Booking status data will appear when bookings are created.
      </div>
    );
  }

  const radius = 78;
  const circumference = 2 * Math.PI * radius;
  const segments = data.map((item, index) => {
    const length = total ? (item.count / total) * circumference : 0;
    const elapsed = data
      .slice(0, index)
      .reduce((sum, previous) => sum + previous.count, 0);
    const offset = total ? -(elapsed / total) * circumference : 0;
    return { ...item, length, offset };
  });

  return (
    <div className="mt-4 flex flex-col items-center gap-5 sm:flex-row sm:justify-center sm:gap-8">
      <svg
        role="img"
        aria-label="Booking status distribution donut chart"
        viewBox="0 0 220 220"
        className="size-48 shrink-0"
      >
        <circle
          cx="110"
          cy="110"
          r={radius}
          fill="none"
          stroke="var(--color-muted)"
          strokeWidth="22"
        />
        {segments.map((segment) => (
          <circle
            key={segment.status}
            cx="110"
            cy="110"
            r={radius}
            fill="none"
            stroke={statusColors[segment.status]}
            strokeWidth="22"
            strokeDasharray={`${segment.length} ${circumference - segment.length}`}
            strokeDashoffset={segment.offset}
            transform="rotate(-90 110 110)"
          >
            <title>{`${formatStatus(segment.status)}: ${numberFormatter.format(segment.count)}`}</title>
          </circle>
        ))}
        <text
          x="110"
          y="105"
          textAnchor="middle"
          className="fill-foreground text-2xl font-semibold"
        >
          {numberFormatter.format(total)}
        </text>
        <text
          x="110"
          y="128"
          textAnchor="middle"
          className="fill-muted-foreground text-[11px]"
        >
          bookings
        </text>
      </svg>
      <ul className="w-full max-w-56 space-y-3">
        {data.map((item) => (
          <li key={item.status} className="flex items-center justify-between gap-4 text-sm">
            <span className="flex min-w-0 items-center gap-2 text-muted-foreground">
              <span
                className="size-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: statusColors[item.status] }}
                aria-hidden="true"
              />
              <span className="truncate">{formatStatus(item.status)}</span>
            </span>
            <span className="font-medium tabular-nums text-foreground">
              {numberFormatter.format(item.count)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function StatusBadge({ children, styles }) {
  return (
    <span
      className={`inline-flex min-h-6 items-center rounded-full px-2.5 text-[11px] font-semibold ${styles[children] || "bg-muted text-muted-foreground"}`}
    >
      {formatStatus(children)}
    </span>
  );
}

function BookingDetailsLink({ booking }) {
  return (
    <Link
      href={`/dashboard/admin/bookings/${encodeURIComponent(booking.bookingId)}`}
      aria-label={`View details for booking ${booking.bookingId}`}
      className="inline-flex min-h-9 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-primary transition-colors hover:bg-primary/10"
    >
      View details
      <ArrowUpRight size={14} aria-hidden="true" />
    </Link>
  );
}

function RecentBookings({ bookings }) {
  return (
    <section className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-sm">
      <div className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <PanelHeader
          title="Recent Bookings"
          description="The latest event requests across the platform."
          icon={ClipboardList}
        />
        <Link
          href="/dashboard/admin/bookings"
          className="inline-flex min-h-9 items-center gap-1 self-start rounded-lg px-2 text-xs font-semibold text-primary transition-colors hover:bg-primary/10 sm:self-auto"
        >
          All bookings
          <ArrowUpRight size={14} aria-hidden="true" />
        </Link>
      </div>

      {bookings.length === 0 ? (
        <p className="border-t border-border/70 p-8 text-center text-sm text-muted-foreground">
          No bookings are available yet.
        </p>
      ) : (
        <>
          <div className="hidden overflow-x-auto border-t border-border/70 md:block">
            <table className="w-full min-w-[900px] text-left">
              <thead className="bg-muted/45">
                <tr className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                  <th className="px-6 py-3">Customer</th>
                  <th className="px-4 py-3">Package</th>
                  <th className="px-4 py-3">Event date</th>
                  <th className="px-4 py-3 text-right">Total amount</th>
                  <th className="px-4 py-3">Booking status</th>
                  <th className="px-4 py-3">Payment</th>
                  <th className="px-4 py-3">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {bookings.map((booking) => (
                  <tr key={booking.bookingId} className="text-sm">
                    <td className="px-6 py-4">
                      <p className="font-medium text-foreground">{booking.customerName}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {booking.bookingId}
                      </p>
                    </td>
                    <td className="max-w-52 truncate px-4 py-4 text-muted-foreground">
                      {booking.packageName}
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 text-muted-foreground">
                      {formatDate(booking.eventDate)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 text-right font-medium tabular-nums text-foreground">
                      {formatCurrency(booking.totalAmount)}
                    </td>
                    <td className="px-4 py-4">
                      <StatusBadge styles={bookingStatusStyles}>
                        {booking.bookingStatus}
                      </StatusBadge>
                    </td>
                    <td className="px-4 py-4">
                      <StatusBadge styles={paymentStatusStyles}>
                        {booking.paymentStatus}
                      </StatusBadge>
                    </td>
                    <td className="px-4 py-4">
                      <BookingDetailsLink booking={booking} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="space-y-3 border-t border-border/70 p-4 md:hidden">
            {bookings.map((booking) => (
              <article
                key={booking.bookingId}
                className="rounded-xl border border-border/70 bg-background/70 p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-foreground">
                      {booking.customerName}
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {booking.bookingId} · {formatDate(booking.eventDate)}
                    </p>
                  </div>
                  <p className="shrink-0 text-sm font-semibold tabular-nums text-foreground">
                    {formatCurrency(booking.totalAmount)}
                  </p>
                </div>
                <p className="mt-3 truncate text-sm text-muted-foreground">
                  {booking.packageName}
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <StatusBadge styles={bookingStatusStyles}>
                    {booking.bookingStatus}
                  </StatusBadge>
                  <StatusBadge styles={paymentStatusStyles}>
                    {booking.paymentStatus}
                  </StatusBadge>
                  <span className="ml-auto">
                    <BookingDetailsLink booking={booking} />
                  </span>
                </div>
              </article>
            ))}
          </div>
        </>
      )}
    </section>
  );
}

function PopularPackages({ packages }) {
  return (
    <section className="rounded-2xl border border-border/80 bg-card p-5 shadow-sm sm:p-6">
      <PanelHeader
        title="Popular Packages"
        description="Packages customers book most often."
        icon={Package}
      />
      {packages.length > 0 ? (
        <ul className="mt-5 divide-y divide-border/70">
          {packages.map((item, index) => (
            <li
              key={item.packageId}
              className="flex items-center gap-3 py-3 first:pt-0 last:pb-0"
            >
              <span className="w-5 shrink-0 text-xs font-semibold tabular-nums text-muted-foreground">
                {String(index + 1).padStart(2, "0")}
              </span>
              <div
                role="img"
                aria-label={`${item.packageName} package`}
                className="size-14 shrink-0 rounded-xl bg-secondary bg-cover bg-center"
                style={item.image ? {
                  backgroundImage: `linear-gradient(0deg, rgb(29 48 36 / 10%), transparent), url("${item.image}")`,
                } : undefined}
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-foreground">
                  {item.packageName}
                </p>
                <p className="mt-1 truncate text-xs text-muted-foreground">
                  {item.managerName}
                </p>
              </div>
              <div className="shrink-0 text-right">
                <p className="text-sm font-semibold tabular-nums text-foreground">
                  {numberFormatter.format(item.totalBookings)}
                </p>
                <p className="text-[10px] text-muted-foreground">bookings</p>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-5 rounded-xl bg-muted/60 p-4 text-sm text-muted-foreground">
          Package popularity will appear when bookings are created.
        </p>
      )}
    </section>
  );
}

function AwaitingPayment({ pendingPayments }) {
  const { bookings, count, totalAmount } = pendingPayments;

  return (
    <section className="rounded-2xl border border-border/80 bg-card p-5 shadow-sm sm:p-6">
      <PanelHeader
        title="Awaiting Payment"
        description="Completed bookings with an outstanding balance."
        icon={CreditCard}
        trailing={
          <div className="shrink-0 text-right">
            <p className="text-xs font-semibold text-foreground">
              {numberFormatter.format(count)} due
            </p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              {formatCurrency(totalAmount)}
            </p>
          </div>
        }
      />
      {bookings.length > 0 ? (
        <ul className="mt-5 divide-y divide-border/70">
          {bookings.map((booking) => (
            <li
              key={booking.bookingId}
              className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-foreground">
                  {booking.customerName}
                </p>
                <p className="mt-1 truncate text-xs text-muted-foreground">
                  {booking.packageName}
                </p>
              </div>
              <p className="shrink-0 text-sm font-semibold tabular-nums text-foreground">
                {formatCurrency(booking.totalAmount)}
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-5 rounded-xl bg-muted/60 p-4 text-sm text-muted-foreground">
          No completed bookings are awaiting payment.
        </p>
      )}
    </section>
  );
}

function OverviewHeader() {
  return (
    <header>
      <p className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-primary">
        Platform performance
      </p>
      <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
        Admin Overview
      </h1>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-base">
        A snapshot of marketplace activity, booking trends, and revenue across
        CaterPro.
      </p>
    </header>
  );
}

function OverviewLoading() {
  return (
    <div role="status" aria-live="polite" className="space-y-6">
      <span className="sr-only">Loading admin overview</span>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
        {Array.from({ length: 8 }, (_, index) => (
          <div
            key={index}
            className="h-32 animate-pulse rounded-2xl border border-border/80 bg-card"
          />
        ))}
      </div>
      <div className="grid gap-5 xl:grid-cols-2">
        <div className="h-80 animate-pulse rounded-2xl border border-border/80 bg-card" />
        <div className="h-80 animate-pulse rounded-2xl border border-border/80 bg-card" />
      </div>
      <div className="h-64 animate-pulse rounded-2xl border border-border/80 bg-card" />
    </div>
  );
}

function OverviewError({ message, onRetry }) {
  return (
    <div
      role="alert"
      className="flex flex-col gap-4 rounded-2xl border border-destructive/25 bg-destructive/5 p-5 sm:flex-row sm:items-center sm:justify-between"
    >
      <div>
        <h2 className="text-sm font-semibold text-foreground">
          Overview data couldn&apos;t load
        </h2>
        <p className="mt-1 text-sm leading-5 text-muted-foreground">{message}</p>
      </div>
      <Button
        type="button"
        variant="outline"
        onClick={onRetry}
        className="gap-2 self-start sm:self-auto"
      >
        <RefreshCw size={15} aria-hidden="true" />
        Retry
      </Button>
    </div>
  );
}

export default function AdminOverview() {
  const [overview, setOverview] = useState(null);
  const [loadState, setLoadState] = useState({ status: "loading", message: "" });
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadOverview() {
      try {
        const result = await apiRequest("/admin/overview", {
          authenticated: true,
          signal: controller.signal,
        });
        if (!isOverviewPayload(result)) {
          throw new ApiError("The CaterPro API returned invalid overview data.");
        }
        setOverview(result);
        setLoadState({ status: "success", message: "" });
      } catch (error) {
        if (error?.name === "AbortError" || controller.signal.aborted) return;
        setLoadState({
          status: "error",
          message: error instanceof Error
            ? error.message
            : "Unable to load the admin overview.",
        });
      }
    }

    loadOverview();
    return () => controller.abort();
  }, [retryCount]);

  function retryLoading() {
    setLoadState({ status: "loading", message: "" });
    setRetryCount((count) => count + 1);
  }

  const metrics = overview
    ? [
        {
          label: "Total Customers",
          value: overview.totalCustomers,
          detail: "Registered customer accounts",
          icon: "customers",
        },
        {
          label: "Total Catering Managers",
          value: overview.totalManagers,
          detail: "Registered marketplace managers",
          icon: "managers",
        },
        {
          label: "Total Packages",
          value: overview.totalPackages,
          detail: "Catering packages on the platform",
          icon: "packages",
        },
        {
          label: "Total Bookings",
          value: overview.totalBookings,
          detail: "Across all booking statuses",
          icon: "bookings",
        },
        {
          label: "Completed Events",
          value: overview.completedEvents,
          detail: "Events marked as completed",
          icon: "completed",
        },
        {
          label: "Total Revenue Received",
          value: overview.totalRevenue,
          detail: "Payments marked as paid",
          icon: "revenue",
          format: "currency",
        },
        {
          label: "Pending Payments",
          value: overview.pendingPayments.totalAmount,
          detail: `${numberFormatter.format(overview.pendingPayments.count)} completed bookings due`,
          icon: "payments",
          format: "currency",
        },
      ]
    : [];

  return (
    <div className="space-y-7">
      <OverviewHeader />
      {loadState.status === "loading" && <OverviewLoading />}
      {loadState.status === "error" && (
        <OverviewError message={loadState.message} onRetry={retryLoading} />
      )}
      {loadState.status === "success" && overview && (
        <>
          <section aria-label="Platform statistics">
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
              {metrics.map((metric) => (
                <MetricCard key={metric.label} metric={metric} />
              ))}
            </div>
          </section>

          <section
            aria-label="Platform analytics"
            className="grid gap-5 xl:grid-cols-2"
          >
            <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-sm sm:p-6">
              <PanelHeader
                title="Monthly Revenue"
                description="Revenue received across the last twelve event months."
                icon={Banknote}
              />
              <MonthlyRevenueChart data={overview.monthlyRevenue} />
            </div>
            <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-sm sm:p-6">
              <PanelHeader
                title="Booking Status Distribution"
                description="Bookings grouped by their current status."
                icon={ClipboardList}
              />
              <BookingStatusChart data={overview.bookingStatusDistribution} />
            </div>
          </section>

          <RecentBookings bookings={overview.recentBookings} />

          <section
            aria-label="Packages and payments"
            className="grid gap-5 xl:grid-cols-2"
          >
            <PopularPackages packages={overview.popularPackages} />
            <AwaitingPayment pendingPayments={overview.pendingPayments} />
          </section>
        </>
      )}
    </div>
  );
}
