"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CalendarDays, Search, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ApiError, apiRequest } from "@/lib/api-client";
import {
  isPaymentList,
  PAYMENT_STATUSES,
} from "./customer-payment-utils";
import {
  PaymentHistoryCards,
  PaymentHistoryEmptyState,
  PaymentHistoryError,
  PaymentHistoryPagination,
  PaymentHistorySkeleton,
  PaymentHistoryTable,
} from "./customer-payment-components";

const PAGE_SIZE = 20;
const DEFAULT_FILTERS = {
  search: "",
  status: "",
  paymentDateFrom: "",
  paymentDateTo: "",
};

function formatStatus(status) {
  return status.replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export default function CustomerPayments() {
  const router = useRouter();
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [draftFilters, setDraftFilters] = useState(DEFAULT_FILTERS);
  const [page, setPage] = useState(1);
  const [retryCount, setRetryCount] = useState(0);
  const [dateError, setDateError] = useState("");
  const [loadResult, setLoadResult] = useState({ key: "", status: "loading" });

  const requestKey = JSON.stringify([page, filters, retryCount]);
  const currentResult = loadResult.key === requestKey
    ? loadResult
    : { status: "loading" };
  const hasActiveFilters = Boolean(
    filters.search
    || filters.status
    || filters.paymentDateFrom
    || filters.paymentDateTo,
  );
  const hasDraftFilters = Boolean(
    draftFilters.search.trim()
    || draftFilters.status
    || draftFilters.paymentDateFrom
    || draftFilters.paymentDateTo,
  );

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({
      page: String(page),
      limit: String(PAGE_SIZE),
    });
    if (filters.search) params.set("search", filters.search);
    if (filters.status) params.set("status", filters.status);
    if (filters.paymentDateFrom) params.set("paymentDateFrom", filters.paymentDateFrom);
    if (filters.paymentDateTo) params.set("paymentDateTo", filters.paymentDateTo);

    async function loadPayments() {
      try {
        const result = await apiRequest(`/customers/payments?${params.toString()}`, {
          authenticated: true,
          signal: controller.signal,
        });
        if (!isPaymentList(result)) {
          throw new ApiError("The CaterPro API returned invalid payment history data.");
        }

        const lastPage = Math.max(result.pagination.totalPages, 1);
        if (page > lastPage) {
          setPage(lastPage);
          return;
        }
        setLoadResult({ key: requestKey, status: "success", data: result });
      } catch (error) {
        if (error?.name === "AbortError" || controller.signal.aborted) return;
        if (error instanceof ApiError && error.status === 401) {
          toast.error("Your sign-in has expired. Please sign in again.");
          router.push(
            `/login?returnTo=${encodeURIComponent("/dashboard/customer/payments")}`,
          );
          return;
        }
        setLoadResult({
          key: requestKey,
          status: "error",
          message: error instanceof Error ? error.message : "Unable to load payment history.",
        });
      }
    }

    loadPayments();
    return () => controller.abort();
  }, [filters, page, requestKey, router]);

  function updateDraftFilter(key, value) {
    setDraftFilters((current) => ({ ...current, [key]: value }));
    setDateError("");
  }

  function applyFilters(event) {
    event.preventDefault();
    if (
      draftFilters.paymentDateFrom
      && draftFilters.paymentDateTo
      && draftFilters.paymentDateFrom > draftFilters.paymentDateTo
    ) {
      setDateError("The end date must be on or after the start date.");
      return;
    }
    setDateError("");
    setPage(1);
    setFilters({
      ...draftFilters,
      search: draftFilters.search.trim(),
    });
  }

  function clearFilters() {
    setDraftFilters(DEFAULT_FILTERS);
    setFilters(DEFAULT_FILTERS);
    setDateError("");
    setPage(1);
  }

  function retryLoading() {
    setRetryCount((count) => count + 1);
  }

  return (
    <div className="space-y-6 sm:space-y-7">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-primary">
            Customer workspace
          </p>
          <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            Payment history
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-base">
            Review payment attempts and verified transactions for your CaterPro bookings.
          </p>
        </div>
        <Link
          href="/dashboard/customer/bookings"
          className="inline-flex min-h-10 items-center gap-2 self-start rounded-xl border border-border bg-card px-4 text-sm font-semibold text-foreground transition-colors hover:bg-muted"
        >
          View bookings
        </Link>
      </header>

      <form
        onSubmit={applyFilters}
        className="rounded-2xl border border-border/75 bg-card p-4 shadow-sm sm:p-5"
        aria-label="Filter payment history"
      >
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <label className="text-xs font-medium text-muted-foreground xl:col-span-1">
            Search payment, booking, package, or transaction
            <span className="relative mt-1.5 block">
              <Search
                size={15}
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
              />
              <input
                type="search"
                value={draftFilters.search}
                onChange={(event) => updateDraftFilter("search", event.target.value)}
                maxLength={100}
                placeholder="Enter a search term"
                className="min-h-11 w-full rounded-xl border border-input bg-background pl-9 pr-3 text-sm text-foreground outline-none transition placeholder:text-muted-foreground/75 focus:border-ring focus:ring-3 focus:ring-ring/15"
              />
            </span>
          </label>

          <label className="text-xs font-medium text-muted-foreground">
            Payment status
            <select
              value={draftFilters.status}
              onChange={(event) => updateDraftFilter("status", event.target.value)}
              className="mt-1.5 min-h-11 w-full rounded-xl border border-input bg-background px-3 text-sm text-foreground outline-none transition focus:border-ring focus:ring-3 focus:ring-ring/15"
            >
              <option value="">All statuses</option>
              {PAYMENT_STATUSES.map((status) => (
                <option key={status} value={status}>{formatStatus(status)}</option>
              ))}
            </select>
          </label>

          <label className="text-xs font-medium text-muted-foreground">
            Payment date from
            <span className="relative mt-1.5 block">
              <CalendarDays
                size={15}
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
              />
              <input
                type="date"
                value={draftFilters.paymentDateFrom}
                onChange={(event) => updateDraftFilter("paymentDateFrom", event.target.value)}
                className="min-h-11 w-full rounded-xl border border-input bg-background pl-9 pr-3 text-sm text-foreground outline-none transition focus:border-ring focus:ring-3 focus:ring-ring/15"
              />
            </span>
          </label>

          <label className="text-xs font-medium text-muted-foreground">
            Payment date to
            <span className="relative mt-1.5 block">
              <CalendarDays
                size={15}
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
              />
              <input
                type="date"
                value={draftFilters.paymentDateTo}
                onChange={(event) => updateDraftFilter("paymentDateTo", event.target.value)}
                className="min-h-11 w-full rounded-xl border border-input bg-background pl-9 pr-3 text-sm text-foreground outline-none transition focus:border-ring focus:ring-3 focus:ring-ring/15"
              />
            </span>
          </label>
        </div>

        {dateError && <p role="alert" className="mt-3 text-xs text-destructive">{dateError}</p>}

        <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-border/60 pt-4">
          {hasDraftFilters && (
            <Button type="button" variant="ghost" onClick={clearFilters} className="gap-1.5">
              <X size={15} aria-hidden="true" />
              Clear filters
            </Button>
          )}
          <Button type="submit" disabled={Boolean(dateError)} className="gap-1.5">
            Apply filters
          </Button>
        </div>
      </form>

      {currentResult.status === "loading" && <PaymentHistorySkeleton />}

      {currentResult.status === "error" && (
        <PaymentHistoryError message={currentResult.message} onRetry={retryLoading} />
      )}

      {currentResult.status === "success" && (
        currentResult.data.items.length === 0 ? (
          <PaymentHistoryEmptyState
            filtered={hasActiveFilters}
            onClear={clearFilters}
          />
        ) : (
          <section
            className="overflow-hidden rounded-2xl border border-border/75 bg-card shadow-[0_8px_28px_rgba(29,48,36,0.035)]"
            aria-label="Customer payment records"
          >
            <PaymentHistoryTable payments={currentResult.data.items} />
            <PaymentHistoryCards payments={currentResult.data.items} />
            <PaymentHistoryPagination
              pagination={currentResult.data.pagination}
              onPageChange={setPage}
            />
          </section>
        )
      )}
    </div>
  );
}
