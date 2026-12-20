"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Banknote,
  CalendarCheck,
  CalendarClock,
  CalendarDays,
  ChartNoAxesCombined,
  CirclePlus,
  ClipboardList,
  CreditCard,
  MapPin,
  RefreshCw,
  Utensils,
  UsersRound,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import { ApiError, apiRequest } from "@/lib/api-client";

const currencyFormatter = new Intl.NumberFormat("en-BD", {
  style: "currency",
  currency: "BDT",
  maximumFractionDigits: 0,
});
const numberFormatter = new Intl.NumberFormat("en-BD");

const metricIcons = {
  packages: Utensils,
  bookings: ClipboardList,
  confirmed: CalendarCheck,
  completed: CalendarClock,
  revenue: Banknote,
  payments: CreditCard,
};

const chartStatusColors = {
  confirmed: "var(--color-primary)",
  pending: "var(--color-accent)",
  completed: "var(--color-chart-4)",
  cancelled: "var(--color-destructive)",
};

const statusStyles = {
  confirmed: "bg-primary/10 text-primary",
  pending: "bg-amber-500/15 text-amber-900 dark:text-amber-200",
  completed: "bg-emerald-500/10 text-emerald-800 dark:text-emerald-300",
  cancelled: "bg-destructive/10 text-destructive",
  preparation: "bg-sky-500/10 text-sky-800 dark:text-sky-300",
  in_progress: "bg-indigo-500/10 text-indigo-800 dark:text-indigo-300",
  preparing: "bg-sky-500/10 text-sky-800 dark:text-sky-300",
  ready: "bg-accent/35 text-foreground",
};

const quickActions = [
  {
    label: "Create Package",
    description: "Add a new catering offer",
    href: "/dashboard/manager/packages",
    icon: Utensils,
  },
  {
    label: "View Booking Requests",
    description: "Review customer requests",
    href: "/dashboard/manager/bookings",
    icon: ClipboardList,
  },
  {
    label: "Manage Events",
    description: "Prepare for upcoming events",
    href: "/dashboard/manager/events",
    icon: CalendarDays,
  },
  {
    label: "View Payments",
    description: "Check revenue and payments",
    href: "/dashboard/manager/payments",
    icon: CreditCard,
  },
];

function formatCurrency(value) {
  return currencyFormatter.format(value);
}

function formatDate(value) {
  const dateValue = /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? `${value}T00:00:00.000Z`
    : value;
  return new Intl.DateTimeFormat("en-BD", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(dateValue));
}

function formatCurrentDate(value) {
  return new Intl.DateTimeFormat("en-BD", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Dhaka",
  }).format(value);
}

function formatMonth(value) {
  return new Intl.DateTimeFormat("en", {
    month: "short",
    timeZone: "UTC",
  }).format(new Date(`${value}-01T00:00:00Z`));
}

function compactCurrency(value) {
  return `৳${Math.round(value / 1000)}k`;
}

function formatStatus(value) {
  return value
    .split(/[_-]/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function isNonNegativeInteger(value) {
  return Number.isSafeInteger(value) && value >= 0;
}

function isNonNegativeNumber(value) {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

function isManagerOverviewPayload(value) {
  return (
    value !== null &&
    typeof value === "object" &&
    [
      "totalCateringPackages",
      "totalBookingRequests",
      "confirmedBookings",
      "completedEvents",
      "successfulTransactions",
      "completedEventsAwaitingPayment",
    ].every((key) => isNonNegativeInteger(value[key])) &&
    isNonNegativeNumber(value.totalRevenueReceived) &&
    Array.isArray(value.monthlyRevenue) &&
    value.monthlyRevenue.length === 12 &&
    value.monthlyRevenue.every(
      (item) =>
        item !== null &&
        typeof item === "object" &&
        /^\d{4}-(0[1-9]|1[0-2])$/.test(item.month) &&
        isNonNegativeNumber(item.revenue),
    ) &&
    Array.isArray(value.bookingStatusDistribution) &&
    value.bookingStatusDistribution.every(
      (item) =>
        item !== null &&
        typeof item === "object" &&
        typeof item.status === "string" &&
        isNonNegativeInteger(item.count),
    ) &&
    Array.isArray(value.mostPopularPackages) &&
    value.mostPopularPackages.every(
      (item) =>
        item !== null &&
        typeof item === "object" &&
        typeof item.packageId === "string" &&
        typeof item.packageName === "string" &&
        isNonNegativeInteger(item.bookingCount) &&
        isNonNegativeInteger(item.guestCount),
    ) &&
    Array.isArray(value.recentBookingRequests) &&
    value.recentBookingRequests.every(
      (item) =>
        item !== null &&
        typeof item === "object" &&
        typeof item.bookingId === "string" &&
        typeof item.customerName === "string" &&
        typeof item.packageName === "string" &&
        typeof item.eventDate === "string" &&
        isNonNegativeInteger(item.guestCount) &&
        isNonNegativeNumber(item.totalAmount) &&
        typeof item.bookingStatus === "string",
    ) &&
    Array.isArray(value.upcomingEvents) &&
    value.upcomingEvents.every(
      (item) =>
        item !== null &&
        typeof item === "object" &&
        typeof item.bookingId === "string" &&
        typeof item.packageName === "string" &&
        typeof item.eventDate === "string" &&
        typeof item.location === "string" &&
        isNonNegativeInteger(item.guestCount) &&
        typeof item.eventStatus === "string",
    )
  );
}

function PanelHeader({ title, description, icon: Icon, trailing }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="flex min-w-0 items-start gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-muted text-primary">
          <Icon size={17} aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h2 className="text-base font-semibold text-foreground">{title}</h2>
          <p className="mt-1 text-xs leading-5 text-muted-foreground">{description}</p>
        </div>
      </div>
      {trailing}
    </div>
  );
}

function EmptyState({ icon: Icon, title, description }) {
  return (
    <div className="flex min-h-44 flex-col items-center justify-center rounded-xl border border-dashed border-border px-5 py-8 text-center">
      <span className="flex size-10 items-center justify-center rounded-xl bg-muted text-primary">
        <Icon size={18} aria-hidden="true" />
      </span>
      <p className="mt-3 text-sm font-semibold text-foreground">{title}</p>
      <p className="mt-1 max-w-sm text-xs leading-5 text-muted-foreground">{description}</p>
    </div>
  );
}

function MetricCard({ metric }) {
  const Icon = metricIcons[metric.icon];
  const value =
    metric.format === "currency"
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

export function RevenueAnalyticsChart({ data }) {
  if (!data.length || data.every((item) => item.revenue === 0)) {
    return (
      <EmptyState
        icon={ChartNoAxesCombined}
        title="No revenue data yet"
        description="Revenue trends will appear here as payments are recorded."
      />
    );
  }

  const width = 680;
  const height = 278;
  const plot = { left: 70, top: 18, width: 590, height: 190 };
  const maxRevenue = Math.max(...data.map((item) => item.revenue), 1);
  const axisMaximum = Math.ceil(maxRevenue / 25000) * 25000;
  const baseline = plot.top + plot.height;
  const bandWidth = plot.width / data.length;
  const barWidth = Math.min(46, bandWidth * 0.52);

  return (
    <svg
      role="img"
      aria-label="Monthly revenue received over the last twelve months"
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
              fill={index === data.length - 1 ? "var(--color-accent)" : "var(--color-primary)"}
              fillOpacity={index === data.length - 1 ? 1 : 0.78}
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

  if (!total) {
    return (
      <EmptyState
        icon={ClipboardList}
        title="No booking requests yet"
        description="Booking status distribution will appear when customers send requests."
      />
    );
  }

  const radius = 72;
  const circumference = 2 * Math.PI * radius;
  const segments = data.map((item, index) => {
    const length = (item.count / total) * circumference;
    const elapsed = data
      .slice(0, index)
      .reduce((sum, previous) => sum + previous.count, 0);
    return {
      ...item,
      length,
      offset: -(elapsed / total) * circumference,
    };
  });

  return (
    <div className="mt-4 flex flex-col items-center gap-5 sm:flex-row sm:justify-center sm:gap-8">
      <svg
        role="img"
        aria-label="Booking status distribution donut chart"
        viewBox="0 0 200 200"
        className="size-44 shrink-0"
      >
        <circle
          cx="100"
          cy="100"
          r={radius}
          fill="none"
          stroke="var(--color-muted)"
          strokeWidth="20"
        />
        {segments.map((segment) => (
          <circle
            key={segment.status}
            cx="100"
            cy="100"
            r={radius}
            fill="none"
            stroke={chartStatusColors[segment.status] || "var(--color-muted-foreground)"}
            strokeWidth="20"
            strokeDasharray={`${segment.length} ${circumference - segment.length}`}
            strokeDashoffset={segment.offset}
            transform="rotate(-90 100 100)"
          >
            <title>{`${formatStatus(segment.status)}: ${numberFormatter.format(segment.count)}`}</title>
          </circle>
        ))}
        <text
          x="100"
          y="96"
          textAnchor="middle"
          className="fill-foreground text-2xl font-semibold"
        >
          {numberFormatter.format(total)}
        </text>
        <text
          x="100"
          y="119"
          textAnchor="middle"
          className="fill-muted-foreground text-[11px]"
        >
          requests
        </text>
      </svg>
      <ul className="w-full max-w-56 space-y-3">
        {data.map((item) => (
          <li key={item.status} className="flex items-center justify-between gap-4 text-sm">
            <span className="flex min-w-0 items-center gap-2 text-muted-foreground">
              <span
                className="size-2.5 shrink-0 rounded-full"
                style={{
                  backgroundColor:
                    chartStatusColors[item.status] || "var(--color-muted-foreground)",
                }}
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

function StatusBadge({ status }) {
  const key = status.toLowerCase().replace(/[\s-]+/g, "_");
  return (
    <span
      className={`inline-flex min-h-6 items-center rounded-full px-2.5 text-[11px] font-semibold ${
        statusStyles[key] || "bg-muted text-muted-foreground"
      }`}
    >
      {formatStatus(status)}
    </span>
  );
}

function BookingDetailsLink({ booking }) {
  return (
    <Link
      href="/dashboard/manager/bookings"
      aria-label={`View details for booking ${booking.bookingId}`}
      className="inline-flex min-h-9 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-primary transition-colors hover:bg-primary/10"
    >
      View details
      <ArrowUpRight size={14} aria-hidden="true" />
    </Link>
  );
}

function RecentBookingRequests({ bookings }) {
  return (
    <section className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-sm">
      <div className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <PanelHeader
          title="Recent Booking Requests"
          description="The latest requests for your catering packages."
          icon={ClipboardList}
        />
        <Link
          href="/dashboard/manager/bookings"
          className="inline-flex min-h-9 items-center gap-1 self-start rounded-lg px-2 text-xs font-semibold text-primary transition-colors hover:bg-primary/10 sm:self-auto"
        >
          View all requests
          <ArrowUpRight size={14} aria-hidden="true" />
        </Link>
      </div>

      {bookings.length === 0 ? (
        <div className="border-t border-border/70 p-4">
          <EmptyState
            icon={ClipboardList}
            title="No booking requests yet"
            description="New customer requests will appear here."
          />
        </div>
      ) : (
        <>
          <div className="hidden overflow-x-auto border-t border-border/70 md:block">
            <table className="w-full min-w-[980px] text-left">
              <thead className="bg-muted/45">
                <tr className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                  <th className="px-6 py-3">Customer</th>
                  <th className="px-4 py-3">Package</th>
                  <th className="px-4 py-3">Event date</th>
                  <th className="px-4 py-3 text-right">Guests</th>
                  <th className="px-4 py-3 text-right">Total amount</th>
                  <th className="px-4 py-3">Booking status</th>
                  <th className="px-4 py-3">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {bookings.map((booking) => (
                  <tr key={booking.bookingId} className="text-sm">
                    <td className="px-6 py-4">
                      <p className="font-medium text-foreground">{booking.customerName}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">{booking.bookingId}</p>
                    </td>
                    <td className="max-w-56 truncate px-4 py-4 text-muted-foreground">
                      {booking.packageName}
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 text-muted-foreground">
                      {formatDate(booking.eventDate)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 text-right tabular-nums text-muted-foreground">
                      {numberFormatter.format(booking.guestCount)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 text-right font-medium tabular-nums text-foreground">
                      {formatCurrency(booking.totalAmount)}
                    </td>
                    <td className="px-4 py-4">
                      <StatusBadge status={booking.bookingStatus} />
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
                  <StatusBadge status={booking.bookingStatus} />
                  <span className="flex items-center gap-1 text-xs text-muted-foreground">
                    <UsersRound size={14} aria-hidden="true" />
                    {numberFormatter.format(booking.guestCount)} guests
                  </span>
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

function UpcomingEvents({ events }) {
  return (
    <section className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-sm">
      <div className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <PanelHeader
          title="Upcoming Events"
          description="Keep an eye on confirmed catering dates."
          icon={CalendarDays}
        />
        <Link
          href="/dashboard/manager/events"
          className="inline-flex min-h-9 items-center gap-1 self-start rounded-lg px-2 text-xs font-semibold text-primary transition-colors hover:bg-primary/10 sm:self-auto"
        >
          Manage events
          <ArrowUpRight size={14} aria-hidden="true" />
        </Link>
      </div>

      {events.length === 0 ? (
        <div className="border-t border-border/70 p-4">
          <EmptyState
            icon={CalendarDays}
            title="No upcoming events"
            description="Confirmed bookings will appear here when an event is scheduled."
          />
        </div>
      ) : (
        <>
          <div className="hidden overflow-x-auto border-t border-border/70 md:block">
            <table className="w-full min-w-[760px] text-left">
              <thead className="bg-muted/45">
                <tr className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                  <th className="px-6 py-3">Package</th>
                  <th className="px-4 py-3">Event date</th>
                  <th className="px-4 py-3">Location</th>
                  <th className="px-4 py-3 text-right">Guests</th>
                  <th className="px-4 py-3">Event status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {events.map((event) => (
                  <tr key={event.bookingId} className="text-sm">
                    <td className="px-6 py-4 font-medium text-foreground">
                      {event.packageName}
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 text-muted-foreground">
                      {formatDate(event.eventDate)}
                    </td>
                    <td className="px-4 py-4 text-muted-foreground">
                      <span className="flex items-center gap-1.5">
                        <MapPin size={14} className="shrink-0" aria-hidden="true" />
                        {event.location}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 text-right tabular-nums text-muted-foreground">
                      {numberFormatter.format(event.guestCount)}
                    </td>
                    <td className="px-4 py-4">
                      <StatusBadge status={event.eventStatus} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="space-y-3 border-t border-border/70 p-4 md:hidden">
            {events.map((event) => (
              <article
                key={event.bookingId}
                className="rounded-xl border border-border/70 bg-background/70 p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-foreground">
                      {event.packageName}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {formatDate(event.eventDate)}
                    </p>
                  </div>
                  <StatusBadge status={event.eventStatus} />
                </div>
                <p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
                  <MapPin size={14} className="shrink-0" aria-hidden="true" />
                  <span className="truncate">{event.location}</span>
                </p>
                <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
                  <UsersRound size={14} aria-hidden="true" />
                  {numberFormatter.format(event.guestCount)} guests
                </p>
              </article>
            ))}
          </div>
        </>
      )}
    </section>
  );
}

function OverviewLoading() {
  return (
    <div role="status" aria-live="polite" className="space-y-6">
      <span className="sr-only">Loading manager overview</span>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }, (_, index) => (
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
      <div className="h-72 animate-pulse rounded-2xl border border-border/80 bg-card" />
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

export default function ManagerOverview() {
  const { data: session } = authClient.useSession();
  const [overview, setOverview] = useState(null);
  const [loadState, setLoadState] = useState({ status: "loading", message: "" });
  const [retryCount, setRetryCount] = useState(0);
  const managerName = session?.user?.name || "CaterPro Manager";
  const currentDate = formatCurrentDate(new Date());

  useEffect(() => {
    const controller = new AbortController();

    async function loadOverview() {
      try {
        const result = await apiRequest("/manager/overview", {
          authenticated: true,
          signal: controller.signal,
        });
        if (!isManagerOverviewPayload(result)) {
          throw new ApiError("The CaterPro API returned invalid manager overview data.");
        }
        setOverview(result);
        setLoadState({ status: "success", message: "" });
      } catch (error) {
        if (error?.name === "AbortError" || controller.signal.aborted) return;
        setLoadState({
          status: "error",
          message: error instanceof Error
            ? error.message
            : "Unable to load the manager overview.",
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
          label: "Total Catering Packages",
          value: overview.totalCateringPackages,
          detail: "Packages available to customers",
          icon: "packages",
        },
        {
          label: "Total Booking Requests",
          value: overview.totalBookingRequests,
          detail: "Across all request statuses",
          icon: "bookings",
        },
        {
          label: "Confirmed Bookings",
          value: overview.confirmedBookings,
          detail: "Ready for upcoming events",
          icon: "confirmed",
        },
        {
          label: "Completed Events",
          value: overview.completedEvents,
          detail: "Successfully delivered",
          icon: "completed",
        },
        {
          label: "Total Revenue Received",
          value: overview.totalRevenueReceived,
          detail: `${numberFormatter.format(overview.successfulTransactions)} successful transactions`,
          icon: "revenue",
          format: "currency",
        },
        {
          label: "Completed Events Awaiting Payment",
          value: overview.completedEventsAwaitingPayment,
          detail: "Follow up on outstanding payments",
          icon: "payments",
        },
      ]
    : [];

  return (
    <div className="space-y-7 sm:space-y-8">
      <header className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <div className="mb-3">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
              Catering Manager
            </p>
          </div>
          <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            Welcome back, {managerName}
          </h1>
          <p className="mt-2 text-sm leading-6 text-muted-foreground sm:text-base">
            Here&apos;s what&apos;s happening with your catering business.
          </p>
          <p className="mt-3 flex items-center gap-2 text-sm font-medium text-muted-foreground">
            <CalendarDays size={16} aria-hidden="true" />
            <time suppressHydrationWarning>{currentDate}</time>
          </p>
        </div>
        <Link
          href="/dashboard/manager/packages"
          className="inline-flex min-h-11 items-center justify-center gap-2 self-start rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/85 sm:self-auto"
        >
          <CirclePlus size={17} aria-hidden="true" />
          Create Package
        </Link>
      </header>

      {loadState.status === "loading" && <OverviewLoading />}
      {loadState.status === "error" && (
        <OverviewError message={loadState.message} onRetry={retryLoading} />
      )}
      {loadState.status === "success" && overview && (
        <>
          <section aria-label="Manager dashboard statistics">
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {metrics.map((metric) => (
                <MetricCard key={metric.label} metric={metric} />
              ))}
            </div>
          </section>

          <section className="space-y-4" aria-labelledby="manager-quick-actions">
            <div>
              <h2
                id="manager-quick-actions"
                className="text-base font-semibold text-foreground"
              >
                Quick actions
              </h2>
              <p className="mt-1 text-xs leading-5 text-muted-foreground">
                Jump straight to your most-used workspace tools.
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {quickActions.map(({ label, description, href, icon: Icon }) => (
                <Link
                  key={href}
                  href={href}
                  className="group flex min-h-20 items-center gap-3 rounded-2xl border border-border/80 bg-card p-4 shadow-sm transition-colors hover:border-primary/35 hover:bg-muted/40"
                >
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-muted text-primary">
                    <Icon size={18} aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-foreground">
                      {label}
                    </span>
                    <span className="mt-1 block truncate text-xs text-muted-foreground">
                      {description}
                    </span>
                  </span>
                  <ArrowUpRight
                    size={15}
                    className="shrink-0 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </Link>
              ))}
            </div>
          </section>

          <div className="grid gap-5 xl:grid-cols-[1.35fr_1fr]">
            <section className="rounded-2xl border border-border/80 bg-card p-5 shadow-sm sm:p-6">
              <PanelHeader
                title="Revenue Analytics"
                description="Monthly revenue received over the last twelve months."
                icon={ChartNoAxesCombined}
                trailing={
                  <span className="shrink-0 rounded-lg bg-muted px-2.5 py-1.5 text-xs font-medium text-muted-foreground">
                    Last 12 months
                  </span>
                }
              />
              <RevenueAnalyticsChart data={overview.monthlyRevenue} />
            </section>

            <section className="rounded-2xl border border-border/80 bg-card p-5 shadow-sm sm:p-6">
              <PanelHeader
                title="Booking Status Distribution"
                description="A snapshot of requests by current status."
                icon={ClipboardList}
              />
              <BookingStatusChart data={overview.bookingStatusDistribution} />
            </section>
          </div>

          <RecentBookingRequests bookings={overview.recentBookingRequests} />
          <UpcomingEvents events={overview.upcomingEvents} />
        </>
      )}
    </div>
  );
}
