"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Banknote,
  CalendarCheck2,
  CalendarDays,
  ClipboardList,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ApiError, apiRequest } from "@/lib/api-client";
import {
  DashboardSkeleton,
  DashboardStatCard,
  RecentBookings,
} from "./dashboard-components";

function isNonNegativeNumber(value) {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

function isCustomerDashboard(value) {
  return value !== null
    && typeof value === "object"
    && isNonNegativeNumber(value.totalBookings)
    && isNonNegativeNumber(value.pendingBookingRequests)
    && isNonNegativeNumber(value.confirmedBookings)
    && isNonNegativeNumber(value.completedBookings)
    && isNonNegativeNumber(value.totalAmountPaid)
    && Array.isArray(value.recentBookings)
    && value.recentBookings.every((booking) =>
      booking !== null
      && typeof booking === "object"
      && typeof booking.id === "string"
      && booking.package !== null
      && typeof booking.package === "object"
      && typeof booking.package.name === "string"
      && typeof booking.eventDate === "string"
      && Number.isInteger(booking.guestCount)
      && isNonNegativeNumber(booking.totalPrice)
      && typeof booking.bookingStatus === "string"
      && typeof booking.paymentStatus === "string",
    );
}

const metrics = [
  {
    key: "totalBookings",
    label: "Total bookings",
    detail: "All your event requests",
    icon: ClipboardList,
  },
  {
    key: "pendingBookingRequests",
    label: "Pending requests",
    detail: "Waiting for a response",
    icon: CalendarDays,
  },
  {
    key: "confirmedBookings",
    label: "Confirmed bookings",
    detail: "Ready for your event",
    icon: CalendarCheck2,
  },
  {
    key: "completedBookings",
    label: "Completed events",
    detail: "Events successfully served",
    icon: Sparkles,
  },
  {
    key: "totalAmountPaid",
    label: "Total amount paid",
    detail: "Verified payments",
    icon: Banknote,
    format: "currency",
  },
];

export default function CustomerDashboard() {
  const router = useRouter();
  const [overview, setOverview] = useState(null);
  const [loadState, setLoadState] = useState({ status: "loading", message: "" });
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadOverview() {
      try {
        const result = await apiRequest("/customer/dashboard/overview", {
          authenticated: true,
          signal: controller.signal,
        });
        if (!isCustomerDashboard(result)) {
          throw new ApiError("The CaterPro API returned invalid customer dashboard data.");
        }
        setOverview(result);
        setLoadState({ status: "success", message: "" });
      } catch (error) {
        if (error?.name === "AbortError" || controller.signal.aborted) return;
        if (error instanceof ApiError && error.status === 401) {
          toast.error("Your sign-in has expired. Please sign in again.");
          router.push(
            `/login?returnTo=${encodeURIComponent("/dashboard/customer")}`,
          );
          return;
        }
        setLoadState({
          status: "error",
          message: error instanceof Error
            ? error.message
            : "Unable to load your dashboard.",
        });
      }
    }

    loadOverview();
    return () => controller.abort();
  }, [retryCount, router]);

  function retryLoading() {
    setLoadState({ status: "loading", message: "" });
    setRetryCount((count) => count + 1);
  }

  return (
    <div className="space-y-7 sm:space-y-8">
      <section className="relative overflow-hidden rounded-3xl border border-primary/10 bg-card shadow-[0_12px_42px_rgba(29,48,36,0.055)]">
        <div className="absolute -right-12 -top-16 size-56 rounded-full bg-accent/15 blur-3xl" aria-hidden="true" />
        <div className="relative flex flex-col gap-6 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8 lg:p-9">
          <div className="max-w-2xl">
            <p className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-primary">
              <Sparkles size={14} aria-hidden="true" />
              Your CaterPro overview
            </p>
            <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
              Make room for a great event.
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-muted-foreground sm:text-base">
              Keep track of every booking, payment, and memorable meal from one calm place.
            </p>
          </div>
          <Link
            href="/dashboard/customer/packages"
            className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-sm transition-all hover:-translate-y-0.5 hover:bg-primary/90"
          >
            Explore packages
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
      </section>

      {loadState.status === "loading" && <DashboardSkeleton />}

      {loadState.status === "error" && (
        <div
          role="alert"
          className="flex flex-col gap-4 rounded-2xl border border-destructive/25 bg-destructive/5 p-5 sm:flex-row sm:items-center sm:justify-between"
        >
          <div>
            <h2 className="text-sm font-semibold text-foreground">Dashboard data couldn&apos;t load</h2>
            <p className="mt-1 text-sm leading-5 text-muted-foreground">{loadState.message}</p>
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={retryLoading}
            className="gap-2 self-start sm:self-auto"
          >
            <RefreshCw size={15} aria-hidden="true" />
            Retry
          </Button>
        </div>
      )}

      {loadState.status === "success" && overview && (
        <>
          <section aria-label="Customer dashboard statistics">
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
              {metrics.map((metric) => (
                <DashboardStatCard
                  key={metric.key}
                  label={metric.label}
                  detail={metric.detail}
                  value={overview[metric.key]}
                  icon={metric.icon}
                  format={metric.format}
                />
              ))}
            </div>
          </section>

          <RecentBookings bookings={overview.recentBookings} />
        </>
      )}
    </div>
  );
}
