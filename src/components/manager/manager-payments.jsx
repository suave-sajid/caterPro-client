"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Banknote,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  Clock3,
  CreditCard,
  Eye,
  ReceiptText,
  RefreshCw,
  Search,
  TrendingUp,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ApiError, apiRequest } from "@/lib/api-client";
import { RevenueAnalyticsChart } from "./manager-overview";
import {
  formatBdtAmount,
  formatManagerPaymentDate,
  formatManagerPaymentStatus,
  isManagerPaymentDetails,
  isManagerPaymentList,
  isManagerPaymentSummary,
  isManagerPendingPaymentList,
  MANAGER_PAYMENT_STATUSES,
} from "./manager-payment-utils";

const PAGE_SIZE = 20;
const DEFAULT_FILTERS = {
  search: "",
  status: "",
  paymentDateFrom: "",
  paymentDateTo: "",
};

function redirectOnExpiredSession(error, router, redirectingRef) {
  if (!(error instanceof ApiError) || error.status !== 401) return false;
  if (!redirectingRef.current) {
    redirectingRef.current = true;
    toast.error("Your sign-in has expired. Please sign in again.");
    router.push(
      `/login?returnTo=${encodeURIComponent("/dashboard/manager/payments")}`,
    );
  }
  return true;
}

const statusStyles = {
  pending: "bg-amber-500/15 text-amber-900 dark:text-amber-200",
  paid: "bg-emerald-500/10 text-emerald-800 dark:text-emerald-300",
  failed: "bg-destructive/10 text-destructive",
  cancelled: "bg-muted text-muted-foreground",
  refunded: "bg-sky-500/10 text-sky-800 dark:text-sky-300",
  due: "bg-amber-500/15 text-amber-900 dark:text-amber-200",
};

function PaymentStatusBadge({ status }) {
  const label = status === "due"
    ? "Due"
    : formatManagerPaymentStatus(status);
  return (
    <span
      className={`inline-flex min-h-7 items-center rounded-full px-2.5 text-xs font-semibold ${
        statusStyles[status] || "bg-muted text-muted-foreground"
      }`}
    >
      {label}
    </span>
  );
}

function SummaryCard({ title, value, description, icon: Icon, loading }) {
  return (
    <article className="rounded-2xl border border-border/80 bg-card p-4 shadow-sm sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-muted-foreground">{title}</p>
          {loading ? (
            <div
              role="status"
              aria-label={`Loading ${title.toLowerCase()}`}
              className="mt-3 h-8 w-32 animate-pulse rounded bg-muted"
            />
          ) : (
            <p className="mt-2 break-words text-2xl font-semibold tracking-tight text-foreground">
              {value}
            </p>
          )}
        </div>
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Icon size={19} aria-hidden="true" />
        </span>
      </div>
      <p className="mt-3 text-xs leading-5 text-muted-foreground">{description}</p>
    </article>
  );
}

function SectionError({ title, message, onRetry }) {
  return (
    <div
      role="alert"
      className="flex flex-col gap-3 rounded-2xl border border-destructive/25 bg-destructive/5 p-4 text-sm sm:flex-row sm:items-center sm:justify-between"
    >
      <div>
        <p className="font-semibold text-foreground">{title}</p>
        <p className="mt-1 leading-5 text-muted-foreground">{message}</p>
      </div>
      <Button type="button" variant="outline" onClick={onRetry} className="shrink-0 gap-2">
        <RefreshCw size={15} aria-hidden="true" />
        Retry
      </Button>
    </div>
  );
}

function ChartSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading monthly revenue"
      className="mt-5 h-64 animate-pulse rounded-xl bg-muted/60"
    />
  );
}

function ListSkeleton({ rows = 4 }) {
  return (
    <div aria-label="Loading payment records" aria-busy="true">
      <div className="hidden space-y-3 p-5 md:block">
        {Array.from({ length: rows }, (_, index) => (
          <div key={index} className="h-14 animate-pulse rounded-xl bg-muted/70" />
        ))}
      </div>
      <div className="space-y-3 p-4 md:hidden">
        {Array.from({ length: Math.min(rows, 3) }, (_, index) => (
          <div key={index} className="h-40 animate-pulse rounded-xl bg-muted/70" />
        ))}
      </div>
    </div>
  );
}

function EmptyState({ title, description, icon: Icon = ReceiptText }) {
  return (
    <div className="px-5 py-12 text-center">
      <Icon size={27} className="mx-auto text-muted-foreground" aria-hidden="true" />
      <h3 className="mt-3 text-sm font-semibold text-foreground">{title}</h3>
      <p className="mx-auto mt-1 max-w-md text-sm leading-5 text-muted-foreground">
        {description}
      </p>
    </div>
  );
}

function Pagination({ pagination, onPageChange, itemLabel }) {
  const totalPages = Math.max(pagination.totalPages, 1);
  const currentPage = Math.min(pagination.currentPage, totalPages);
  const firstItem = pagination.totalCount === 0
    ? 0
    : (currentPage - 1) * pagination.pageSize + 1;
  const lastItem = Math.min(currentPage * pagination.pageSize, pagination.totalCount);

  return (
    <div className="flex flex-col gap-3 border-t border-border/70 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
      <p className="text-xs text-muted-foreground">
        Showing <span className="font-semibold text-foreground">{firstItem}–{lastItem}</span> of{" "}
        <span className="font-semibold text-foreground">
          {pagination.totalCount.toLocaleString("en-BD")}
        </span>{" "}
        {itemLabel}
      </p>
      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={currentPage <= 1}
          onClick={() => onPageChange(currentPage - 1)}
          className="gap-1"
        >
          <ChevronLeft size={15} aria-hidden="true" />
          Previous
        </Button>
        <span className="min-w-20 text-center text-xs tabular-nums text-muted-foreground">
          Page {currentPage} of {totalPages}
        </span>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={currentPage >= totalPages}
          onClick={() => onPageChange(currentPage + 1)}
          className="gap-1"
        >
          Next
          <ChevronRight size={15} aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}

function BookingDetailsLink({ bookingId }) {
  return (
    <Link
      href={`/dashboard/manager/bookings?bookingId=${encodeURIComponent(bookingId)}`}
      className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2 text-xs font-semibold text-primary transition-colors hover:bg-primary/5"
    >
      Booking details
      <ArrowRight size={14} aria-hidden="true" />
    </Link>
  );
}

function PendingPayments({ state, onPageChange, onRetry }) {
  if (state.status === "loading") return <ListSkeleton rows={3} />;
  if (state.status === "error") {
    return (
      <div className="p-4 sm:p-5">
        <SectionError
          title="Awaiting payments couldn’t load"
          message={state.error}
          onRetry={onRetry}
        />
      </div>
    );
  }
  if (state.data.items.length === 0) {
    return (
      <EmptyState
        icon={Clock3}
        title="No completed bookings awaiting payment"
        description="Completed bookings with an outstanding balance will appear here."
      />
    );
  }

  return (
    <>
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="bg-muted/45 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
            <tr>
              <th scope="col" className="px-5 py-3">Customer</th>
              <th scope="col" className="px-5 py-3">Package</th>
              <th scope="col" className="px-5 py-3">Event date</th>
              <th scope="col" className="px-5 py-3 text-right">Amount due</th>
              <th scope="col" className="px-5 py-3">Status</th>
              <th scope="col" className="px-5 py-3"><span className="sr-only">Booking details</span></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {state.data.items.map((booking) => (
              <tr key={booking.bookingId} className="transition-colors hover:bg-muted/20">
                <td className="px-5 py-4 font-medium text-foreground">{booking.customerName}</td>
                <td className="px-5 py-4 text-foreground">{booking.eventName}</td>
                <td className="whitespace-nowrap px-5 py-4 text-muted-foreground">
                  {formatManagerPaymentDate(booking.eventDate, { includeTime: false })}
                </td>
                <td className="whitespace-nowrap px-5 py-4 text-right font-semibold tabular-nums text-foreground">
                  {formatBdtAmount(booking.totalAmount)}
                </td>
                <td className="px-5 py-4"><PaymentStatusBadge status={booking.paymentStatus} /></td>
                <td className="px-5 py-4 text-right">
                  <BookingDetailsLink bookingId={booking.bookingId} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="space-y-3 p-3 md:hidden">
        {state.data.items.map((booking) => (
          <article
            key={booking.bookingId}
            className="rounded-xl border border-border/70 bg-card p-4 shadow-sm"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-foreground">{booking.customerName}</p>
                <p className="mt-1 truncate text-xs text-muted-foreground">{booking.eventName}</p>
              </div>
              <PaymentStatusBadge status={booking.paymentStatus} />
            </div>
            <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-border/60 pt-3 text-xs">
              <div>
                <dt className="text-muted-foreground">Event date</dt>
                <dd className="mt-1 font-medium text-foreground">
                  {formatManagerPaymentDate(booking.eventDate, { includeTime: false })}
                </dd>
              </div>
              <div className="text-right">
                <dt className="text-muted-foreground">Amount due</dt>
                <dd className="mt-1 font-semibold tabular-nums text-foreground">
                  {formatBdtAmount(booking.totalAmount)}
                </dd>
              </div>
            </dl>
            <div className="mt-3 border-t border-border/60 pt-2">
              <BookingDetailsLink bookingId={booking.bookingId} />
            </div>
          </article>
        ))}
      </div>
      <Pagination
        pagination={state.data.pagination}
        onPageChange={onPageChange}
        itemLabel="bookings"
      />
    </>
  );
}

function TransactionDetailsDialog({ paymentId, state, onClose, onRetry }) {
  useEffect(() => {
    if (!paymentId) return undefined;
    function closeOnEscape(event) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [paymentId, onClose]);

  if (!paymentId) return null;
  const payment = state.data;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-5">
      <button
        type="button"
        aria-label="Close transaction details"
        className="absolute inset-0 bg-foreground/35 backdrop-blur-[2px]"
        onClick={onClose}
      />
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="manager-transaction-details-title"
        className="relative max-h-[92vh] w-full overflow-y-auto rounded-t-3xl border border-border bg-card p-5 shadow-2xl sm:max-w-2xl sm:rounded-3xl sm:p-6"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-primary">Payment record</p>
            <h2 id="manager-transaction-details-title" className="mt-1 text-lg font-semibold text-foreground">
              Transaction details
            </h2>
          </div>
          <Button type="button" variant="ghost" size="icon" aria-label="Close" onClick={onClose}>
            <X size={17} aria-hidden="true" />
          </Button>
        </div>
        {state.status === "loading" ? (
          <div role="status" aria-label="Loading transaction details" className="mt-5 space-y-3">
            <div className="h-20 animate-pulse rounded-xl bg-muted" />
            <div className="h-36 animate-pulse rounded-xl bg-muted" />
          </div>
        ) : state.status === "notFound" ? (
          <EmptyState
            icon={CircleAlert}
            title="Transaction not found"
            description="This payment may be unavailable or may not belong to your manager account."
          />
        ) : state.status === "error" ? (
          <div className="mt-5">
            <SectionError
              title="Transaction details couldn’t load"
              message={state.error}
              onRetry={onRetry}
            />
          </div>
        ) : payment ? (
          <>
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/70 bg-background/70 p-4">
              <div>
                <p className="text-xs text-muted-foreground">Payment status</p>
                <div className="mt-2"><PaymentStatusBadge status={payment.paymentStatus} /></div>
              </div>
              <div className="text-right">
                <p className="text-xs text-muted-foreground">Payment amount</p>
                <p className="mt-1 text-xl font-semibold tabular-nums text-foreground">
                  {formatBdtAmount(payment.amount)}
                </p>
              </div>
            </div>
            <dl className="mt-4 grid gap-4 rounded-xl border border-border/70 p-4 sm:grid-cols-2">
              <div>
                <dt className="text-xs text-muted-foreground">Customer</dt>
                <dd className="mt-1 text-sm font-medium text-foreground">
                  {payment.customer.name || payment.customerName}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Payment date</dt>
                <dd className="mt-1 text-sm font-medium text-foreground">
                  {formatManagerPaymentDate(payment.paymentDate)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Payment method</dt>
                <dd className="mt-1 break-words text-sm font-medium text-foreground">
                  {payment.paymentMethod || "Not recorded"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Transaction ID</dt>
                <dd className="mt-1 break-all font-mono text-xs font-medium text-foreground">
                  {payment.transactionId || "Not recorded"}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs text-muted-foreground">Payment ID</dt>
                <dd className="mt-1 break-all font-mono text-xs text-muted-foreground">
                  {payment.paymentId}
                </dd>
              </div>
            </dl>
            <section className="mt-4 rounded-xl border border-border/70 p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-foreground">Related booking</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{payment.booking.eventName}</p>
                </div>
                <BookingDetailsLink bookingId={payment.bookingId} />
              </div>
              <dl className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <dt className="text-xs text-muted-foreground">Booking ID</dt>
                  <dd className="mt-1 break-all font-mono text-xs text-foreground">{payment.bookingId}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Event date</dt>
                  <dd className="mt-1 text-sm text-foreground">
                    {formatManagerPaymentDate(payment.booking.eventDate, { includeTime: false })}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Event location</dt>
                  <dd className="mt-1 break-words text-sm text-foreground">
                    {payment.booking.eventLocation}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Guest count</dt>
                  <dd className="mt-1 text-sm text-foreground">
                    {payment.booking.guestCount.toLocaleString("en-BD")}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Booking total</dt>
                  <dd className="mt-1 text-sm font-semibold tabular-nums text-foreground">
                    {formatBdtAmount(payment.booking.totalAmount)}
                  </dd>
                </div>
              </dl>
            </section>
          </>
        ) : null}
      </section>
    </div>
  );
}

export default function ManagerPayments() {
  const router = useRouter();
  const redirectingRef = useRef(false);
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [draftFilters, setDraftFilters] = useState(DEFAULT_FILTERS);
  const [page, setPage] = useState(1);
  const [pendingPage, setPendingPage] = useState(1);
  const [dateError, setDateError] = useState("");
  const [summaryReload, setSummaryReload] = useState(0);
  const [listReload, setListReload] = useState(0);
  const [pendingReload, setPendingReload] = useState(0);
  const [summaryState, setSummaryState] = useState({ key: "", status: "loading" });
  const [listState, setListState] = useState({ key: "", status: "loading" });
  const [pendingState, setPendingState] = useState({ key: "", status: "loading" });
  const [selectedPaymentId, setSelectedPaymentId] = useState(null);
  const [detailsRetry, setDetailsRetry] = useState(0);
  const [detailsState, setDetailsState] = useState({ key: "", status: "loading" });

  const summaryKey = String(summaryReload);
  const listKey = JSON.stringify([page, filters, listReload]);
  const pendingKey = `${pendingPage}:${pendingReload}`;
  const detailsKey = selectedPaymentId
    ? `${selectedPaymentId}:${detailsRetry}`
    : "";
  const currentSummary = summaryState.key === summaryKey
    ? summaryState
    : { status: "loading" };
  const currentList = listState.key === listKey
    ? listState
    : { status: "loading" };
  const currentPending = pendingState.key === pendingKey
    ? pendingState
    : { status: "loading" };
  const currentDetails = detailsState.key === detailsKey
    ? detailsState
    : { status: "loading" };
  const hasActiveFilters = Boolean(
    filters.search || filters.status || filters.paymentDateFrom || filters.paymentDateTo,
  );
  const hasDraftFilters = Boolean(
    draftFilters.search.trim()
    || draftFilters.status
    || draftFilters.paymentDateFrom
    || draftFilters.paymentDateTo,
  );

  useEffect(() => {
    const controller = new AbortController();
    async function loadSummary() {
      try {
        const result = await apiRequest("/manager/payments/summary", {
          authenticated: true,
          signal: controller.signal,
        });
        if (!isManagerPaymentSummary(result)) {
          throw new ApiError("The CaterPro API returned invalid payment summary data.");
        }
        setSummaryState({ key: summaryKey, status: "success", data: result });
      } catch (error) {
        if (error?.name === "AbortError" || controller.signal.aborted) return;
        if (redirectOnExpiredSession(error, router, redirectingRef)) return;
        setSummaryState({
          key: summaryKey,
          status: "error",
          error: error instanceof Error ? error.message : "Unable to load payment summary.",
        });
      }
    }
    loadSummary();
    return () => controller.abort();
  }, [summaryKey, router]);

  useEffect(() => {
    const controller = new AbortController();
    async function loadTransactions() {
      const query = new URLSearchParams({
        page: String(page),
        limit: String(PAGE_SIZE),
      });
      if (filters.search) query.set("search", filters.search);
      if (filters.status) query.set("status", filters.status);
      if (filters.paymentDateFrom) query.set("paymentDateFrom", filters.paymentDateFrom);
      if (filters.paymentDateTo) query.set("paymentDateTo", filters.paymentDateTo);

      try {
        const result = await apiRequest(`/manager/payments?${query.toString()}`, {
          authenticated: true,
          signal: controller.signal,
        });
        if (!isManagerPaymentList(result)) {
          throw new ApiError("The CaterPro API returned invalid transaction history data.");
        }
        const lastPage = Math.max(result.pagination.totalPages, 1);
        if (page > lastPage) {
          setPage(lastPage);
          return;
        }
        setListState({ key: listKey, status: "success", data: result });
      } catch (error) {
        if (error?.name === "AbortError" || controller.signal.aborted) return;
        if (redirectOnExpiredSession(error, router, redirectingRef)) return;
        setListState({
          key: listKey,
          status: "error",
          error: error instanceof Error ? error.message : "Unable to load transactions.",
        });
      }
    }
    loadTransactions();
    return () => controller.abort();
  }, [filters, listKey, page, router]);

  useEffect(() => {
    const controller = new AbortController();
    async function loadPendingPayments() {
      const query = new URLSearchParams({
        page: String(pendingPage),
        limit: String(PAGE_SIZE),
      });
      try {
        const result = await apiRequest(`/manager/payments/pending?${query.toString()}`, {
          authenticated: true,
          signal: controller.signal,
        });
        if (!isManagerPendingPaymentList(result)) {
          throw new ApiError("The CaterPro API returned invalid awaiting-payment data.");
        }
        const lastPage = Math.max(result.pagination.totalPages, 1);
        if (pendingPage > lastPage) {
          setPendingPage(lastPage);
          return;
        }
        setPendingState({ key: pendingKey, status: "success", data: result });
      } catch (error) {
        if (error?.name === "AbortError" || controller.signal.aborted) return;
        if (redirectOnExpiredSession(error, router, redirectingRef)) return;
        setPendingState({
          key: pendingKey,
          status: "error",
          error: error instanceof Error ? error.message : "Unable to load awaiting payments.",
        });
      }
    }
    loadPendingPayments();
    return () => controller.abort();
  }, [pendingKey, pendingPage, router]);

  useEffect(() => {
    if (!selectedPaymentId) return undefined;
    const controller = new AbortController();
    async function loadPaymentDetails() {
      try {
        const result = await apiRequest(
          `/manager/payments/${encodeURIComponent(selectedPaymentId)}`,
          { authenticated: true, signal: controller.signal },
        );
        if (
          !isManagerPaymentDetails(result)
          || result.paymentId.toLowerCase() !== selectedPaymentId.toLowerCase()
        ) {
          throw new ApiError("The CaterPro API returned invalid transaction details.");
        }
        setDetailsState({ key: detailsKey, status: "success", data: result });
      } catch (error) {
        if (error?.name === "AbortError" || controller.signal.aborted) return;
        if (redirectOnExpiredSession(error, router, redirectingRef)) return;
        if (error instanceof ApiError && error.status === 404) {
          setDetailsState({ key: detailsKey, status: "notFound" });
          return;
        }
        setDetailsState({
          key: detailsKey,
          status: "error",
          error: error instanceof Error ? error.message : "Unable to load transaction details.",
        });
      }
    }
    loadPaymentDetails();
    return () => controller.abort();
  }, [detailsKey, selectedPaymentId, router]);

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
    setFilters({ ...draftFilters, search: draftFilters.search.trim() });
  }

  function clearFilters() {
    setDraftFilters(DEFAULT_FILTERS);
    setFilters(DEFAULT_FILTERS);
    setDateError("");
    setPage(1);
  }

  function openDetails(paymentId) {
    setDetailsState({ key: "", status: "loading" });
    setDetailsRetry(0);
    setSelectedPaymentId(paymentId);
  }

  function retryDetails() {
    setDetailsState({ key: "", status: "loading" });
    setDetailsRetry((value) => value + 1);
  }

  const summary = currentSummary.status === "success" ? currentSummary.data : null;
  const listData = currentList.status === "success" ? currentList.data : null;
  const pendingData = currentPending.status === "success" ? currentPending.data : null;

  return (
    <div className="space-y-7">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-primary">
            Catering Manager
          </p>
          <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            Payments &amp; Revenue
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-base">
            Review verified payments, revenue trends, and completed bookings awaiting payment.
          </p>
        </div>
      </header>

      {currentSummary.status === "error" && (
        <SectionError
          title="Payment summary couldn’t load"
          message={currentSummary.error}
          onRetry={() => setSummaryReload((value) => value + 1)}
        />
      )}

      <section aria-label="Revenue summary" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          title="Total verified revenue"
          value={summary ? formatBdtAmount(summary.totalReceivedRevenue) : "—"}
          description="Payments confirmed by the verified payment webhook."
          icon={Banknote}
          loading={currentSummary.status === "loading"}
        />
        <SummaryCard
          title="Successful transactions"
          value={summary?.totalSuccessfulPayments?.toLocaleString("en-BD") ?? "—"}
          description="Verified paid transactions linked to completed bookings."
          icon={CreditCard}
          loading={currentSummary.status === "loading"}
        />
        <SummaryCard
          title="Pending payment amount"
          value={summary ? formatBdtAmount(summary.totalOutstandingAmount) : "—"}
          description="Outstanding totals for completed bookings awaiting payment."
          icon={TrendingUp}
          loading={currentSummary.status === "loading"}
        />
        <SummaryCard
          title="Completed bookings awaiting payment"
          value={summary?.totalPendingPayments?.toLocaleString("en-BD") ?? "—"}
          description="Completed bookings without a verified paid payment."
          icon={Clock3}
          loading={currentSummary.status === "loading"}
        />
      </section>

      <section
        className="rounded-2xl border border-border/80 bg-card p-4 shadow-sm sm:p-5"
        aria-labelledby="manager-monthly-revenue-title"
      >
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <TrendingUp size={19} aria-hidden="true" />
          </span>
          <div>
            <h2 id="manager-monthly-revenue-title" className="font-semibold text-foreground">
              Monthly revenue
            </h2>
            <p className="mt-1 text-xs leading-5 text-muted-foreground">
              Verified payment totals for the latest 12 months.
            </p>
          </div>
        </div>
        {currentSummary.status === "loading" ? (
          <ChartSkeleton />
        ) : currentSummary.status === "error" ? (
          <p className="mt-5 rounded-xl border border-dashed border-border px-5 py-10 text-center text-sm text-muted-foreground">
            Monthly revenue is unavailable until the summary can be loaded.
          </p>
        ) : (
          <RevenueAnalyticsChart data={summary.monthlyRevenue} />
        )}
      </section>

      <section
        className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-sm"
        aria-labelledby="awaiting-payments-title"
      >
        <div className="border-b border-border/70 px-5 py-4 sm:px-6">
          <h2 id="awaiting-payments-title" className="font-semibold text-foreground">
            Completed bookings awaiting payment
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">
            {pendingData
              ? `${pendingData.pagination.totalCount.toLocaleString("en-BD")} bookings`
              : "Outstanding completed bookings"}
          </p>
        </div>
        <PendingPayments
          state={currentPending}
          onPageChange={setPendingPage}
          onRetry={() => setPendingReload((value) => value + 1)}
        />
      </section>

      <section
        className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-sm"
        aria-labelledby="transaction-history-title"
      >
        <div className="flex flex-col gap-4 border-b border-border/70 p-5 sm:px-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 id="transaction-history-title" className="font-semibold text-foreground">
              Transaction history
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              {listData
                ? `${listData.pagination.totalCount.toLocaleString("en-BD")} transactions`
                : "Search and review payment attempts"}
            </p>
          </div>
          <form
            onSubmit={applyFilters}
            className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(13rem,1fr)_10rem_10rem_10rem_auto]"
            aria-label="Filter transaction history"
          >
            <label className="text-xs font-medium text-muted-foreground">
              Search transactions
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
                  placeholder="Customer, payment or transaction"
                  className="min-h-11 w-full rounded-xl border border-input bg-background pl-9 pr-3 text-sm text-foreground outline-none transition placeholder:text-muted-foreground/75 focus:border-ring focus:ring-3 focus:ring-ring/15"
                />
              </span>
            </label>
            <label className="text-xs font-medium text-muted-foreground">
              Payment status
              <select
                value={draftFilters.status}
                onChange={(event) => updateDraftFilter("status", event.target.value)}
                className="mt-1.5 min-h-11 w-full rounded-xl border border-input bg-background px-3 text-sm text-foreground outline-none focus:border-ring focus:ring-3 focus:ring-ring/15"
              >
                <option value="">All statuses</option>
                {MANAGER_PAYMENT_STATUSES.map((status) => (
                  <option key={status} value={status}>{formatManagerPaymentStatus(status)}</option>
                ))}
              </select>
            </label>
            <label className="text-xs font-medium text-muted-foreground">
              Date from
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
                  className="min-h-11 w-full rounded-xl border border-input bg-background pl-9 pr-2 text-sm text-foreground outline-none focus:border-ring focus:ring-3 focus:ring-ring/15"
                />
              </span>
            </label>
            <label className="text-xs font-medium text-muted-foreground">
              Date to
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
                  className="min-h-11 w-full rounded-xl border border-input bg-background pl-9 pr-2 text-sm text-foreground outline-none focus:border-ring focus:ring-3 focus:ring-ring/15"
                />
              </span>
            </label>
            <div className="flex items-end gap-2">
              {hasDraftFilters && (
                <Button type="button" variant="ghost" onClick={clearFilters} className="gap-1.5">
                  <X size={15} aria-hidden="true" />
                  Clear
                </Button>
              )}
              <Button type="submit" className="min-h-11 gap-1.5">
                <Search size={15} aria-hidden="true" />
                Apply
              </Button>
            </div>
          </form>
        </div>

        {dateError && (
          <p role="alert" className="border-b border-border/70 px-5 py-3 text-sm text-destructive sm:px-6">
            {dateError}
          </p>
        )}

        {currentList.status === "error" ? (
          <div className="p-4 sm:p-5">
            <SectionError
              title="Transaction history couldn’t load"
              message={currentList.error}
              onRetry={() => setListReload((value) => value + 1)}
            />
          </div>
        ) : currentList.status === "loading" ? (
          <ListSkeleton />
        ) : currentList.data.items.length === 0 ? (
          <EmptyState
            icon={ReceiptText}
            title={hasActiveFilters ? "No transactions match these filters" : "No transactions yet"}
            description={hasActiveFilters
              ? "Try another search, status, or payment date range."
              : "Verified payment records will appear here when available."}
          />
        ) : (
          <>
            <div className="hidden overflow-x-auto 2xl:block">
              <table className="w-full min-w-[1120px] text-left text-sm">
                <thead className="bg-muted/45 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <th scope="col" className="px-4 py-3">Customer</th>
                    <th scope="col" className="px-4 py-3 text-right">Amount</th>
                    <th scope="col" className="px-4 py-3">Payment method</th>
                    <th scope="col" className="px-4 py-3">Transaction ID</th>
                    <th scope="col" className="px-4 py-3">Status</th>
                    <th scope="col" className="px-4 py-3">Payment date</th>
                    <th scope="col" className="px-4 py-3 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {currentList.data.items.map((payment) => (
                    <tr key={payment.paymentId} className="transition-colors hover:bg-muted/20">
                      <td className="px-4 py-4">
                        <p className="font-medium text-foreground">{payment.customerName}</p>
                        <p className="mt-1 break-all font-mono text-[10px] text-muted-foreground">
                          Booking {payment.bookingId}
                        </p>
                      </td>
                      <td className="whitespace-nowrap px-4 py-4 text-right font-semibold tabular-nums text-foreground">
                        {formatBdtAmount(payment.amount)}
                      </td>
                      <td className="px-4 py-4 text-muted-foreground">
                        {payment.paymentMethod || "Not recorded"}
                      </td>
                      <td className="max-w-48 px-4 py-4">
                        <span className="block truncate font-mono text-xs text-foreground">
                          {payment.transactionId || "Not recorded"}
                        </span>
                      </td>
                      <td className="px-4 py-4"><PaymentStatusBadge status={payment.paymentStatus} /></td>
                      <td className="whitespace-nowrap px-4 py-4 text-xs text-muted-foreground">
                        {formatManagerPaymentDate(payment.paymentDate)}
                      </td>
                      <td className="px-4 py-4 text-right">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => openDetails(payment.paymentId)}
                          className="gap-1.5"
                        >
                          <Eye size={14} aria-hidden="true" />
                          View
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="space-y-3 p-3 2xl:hidden">
              {currentList.data.items.map((payment) => (
                <article
                  key={payment.paymentId}
                  className="rounded-xl border border-border/70 bg-card p-4 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-foreground">
                        {payment.customerName}
                      </p>
                      <p className="mt-1 break-all font-mono text-[10px] text-muted-foreground">
                        Booking {payment.bookingId}
                      </p>
                    </div>
                    <PaymentStatusBadge status={payment.paymentStatus} />
                  </div>
                  <p className="mt-4 text-xl font-semibold tabular-nums text-foreground">
                    {formatBdtAmount(payment.amount)}
                  </p>
                  <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-border/60 pt-3 text-xs">
                    <div className="min-w-0">
                      <dt className="text-muted-foreground">Payment method</dt>
                      <dd className="mt-1 break-words font-medium text-foreground">
                        {payment.paymentMethod || "Not recorded"}
                      </dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="text-muted-foreground">Transaction ID</dt>
                      <dd className="mt-1 break-all font-mono text-foreground">
                        {payment.transactionId || "Not recorded"}
                      </dd>
                    </div>
                    <div className="col-span-2">
                      <dt className="text-muted-foreground">Payment date</dt>
                      <dd className="mt-1 font-medium text-foreground">
                        {formatManagerPaymentDate(payment.paymentDate)}
                      </dd>
                    </div>
                  </dl>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => openDetails(payment.paymentId)}
                    className="mt-4 min-h-10 w-full gap-1.5"
                  >
                    <Eye size={14} aria-hidden="true" />
                    View transaction details
                  </Button>
                </article>
              ))}
            </div>
            <Pagination
              pagination={currentList.data.pagination}
              onPageChange={setPage}
              itemLabel="transactions"
            />
          </>
        )}
      </section>

      <TransactionDetailsDialog
        paymentId={selectedPaymentId}
        state={currentDetails}
        onClose={() => setSelectedPaymentId(null)}
        onRetry={retryDetails}
      />
    </div>
  );
}
