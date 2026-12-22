"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Dialog } from "@base-ui/react/dialog";
import {
  Banknote,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  CircleDollarSign,
  Clock3,
  CreditCard,
  LoaderCircle,
  Search,
  UserRound,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { apiRequest } from "@/lib/api-client";

const PAGE_SIZE = 20;
const paymentStatuses = ["not_due", "due", "paid"];

const currencyFormatter = new Intl.NumberFormat("en-BD", {
  style: "currency",
  currency: "BDT",
  maximumFractionDigits: 2,
});

function isNonNegativeNumber(value) {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

function isParticipant(value) {
  return (
    value === null ||
    (typeof value === "object" &&
      typeof value.id === "string" &&
      (typeof value.name === "string" || value.name === null) &&
      (typeof value.email === "string" || value.email === null) &&
      (typeof value.image === "string" || value.image === null))
  );
}

function isManager(value) {
  return (
    value === null ||
    (typeof value === "object" &&
      typeof value.id === "string" &&
      (typeof value.name === "string" || value.name === null))
  );
}

function isPackage(value) {
  return (
    value === null ||
    (typeof value === "object" &&
      typeof value.id === "string" &&
      (typeof value.name === "string" || value.name === null))
  );
}

function isTransaction(value) {
  return (
    value !== null &&
    typeof value === "object" &&
    (typeof value.transactionId === "string" || value.transactionId === null) &&
    (typeof value.paymentId === "string" || value.paymentId === null) &&
    typeof value.bookingId === "string" &&
    isParticipant(value.customer) &&
    isManager(value.manager) &&
    isPackage(value.package) &&
    isNonNegativeNumber(value.bookingAmount) &&
    (isNonNegativeNumber(value.paymentAmount) || value.paymentAmount === null) &&
    (typeof value.paymentMethod === "string" || value.paymentMethod === null) &&
    ["not_due", "due", "pending", "paid", "failed", "cancelled", "refunded"]
      .includes(value.paymentStatus) &&
    ([null, "pending", "succeeded", "failed"].includes(value.refundStatus)) &&
    (typeof value.stripeRefundId === "string" || value.stripeRefundId === null) &&
    (isNonNegativeNumber(value.refundAmount) || value.refundAmount === null) &&
    (typeof value.refundReason === "string" || value.refundReason === null) &&
    (typeof value.paymentDate === "string" || value.paymentDate === null) &&
    (typeof value.createdAt === "string" || value.createdAt === null)
  );
}

function isPagination(value) {
  return (
    value !== null &&
    typeof value === "object" &&
    Number.isInteger(value.totalCount) &&
    Number.isInteger(value.currentPage) &&
    Number.isInteger(value.totalPages) &&
    Number.isInteger(value.pageSize)
  );
}

function isTransactionList(value) {
  return (
    value !== null &&
    typeof value === "object" &&
    Array.isArray(value.items) &&
    value.items.every(isTransaction) &&
    isPagination(value.pagination)
  );
}

function isTransactionSummary(value) {
  return (
    value !== null &&
    typeof value === "object" &&
    Number.isInteger(value.totalSuccessfulPayments) &&
    value.totalSuccessfulPayments >= 0 &&
    isNonNegativeNumber(value.totalRevenue) &&
    Number.isInteger(value.pendingPayments) &&
    value.pendingPayments >= 0 &&
    value.failedPayments === null
  );
}

function formatCurrency(value) {
  return currencyFormatter.format(value);
}

function formatDate(value, includeTime = false) {
  if (!value) return "Not recorded";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Not recorded";
  return new Intl.DateTimeFormat(
    "en-BD",
    includeTime
      ? {
          day: "numeric",
          month: "short",
          year: "numeric",
          hour: "numeric",
          minute: "2-digit",
          timeZone: "UTC",
        }
      : { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" },
  ).format(date);
}

function formatStatus(value) {
  return value
    .split(/[_-]/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function PaymentStatus({ value }) {
  const styles = value === "paid"
    ? "bg-primary/10 text-primary"
    : value === "refunded"
      ? "bg-emerald-500/15 text-emerald-800 dark:text-emerald-200"
      : value === "failed"
        ? "bg-destructive/10 text-destructive"
        : value === "pending"
          ? "bg-amber-500/15 text-amber-900 dark:text-amber-200"
    : value === "due"
      ? "bg-amber-500/15 text-amber-900 dark:text-amber-200"
      : "bg-muted text-muted-foreground";
  return (
    <span className={`inline-flex max-w-full min-h-7 items-center whitespace-normal rounded-full px-2.5 text-center text-xs font-semibold ${styles}`}>
      {formatStatus(value)}
    </span>
  );
}

function RefundStatus({ value }) {
  const styles = value === "succeeded"
    ? "bg-emerald-500/15 text-emerald-800 dark:text-emerald-200"
    : value === "pending"
      ? "bg-amber-500/15 text-amber-900 dark:text-amber-200"
      : value === "failed"
        ? "bg-destructive/10 text-destructive"
        : "bg-muted text-muted-foreground";
  return (
    <span className={`inline-flex min-h-7 items-center whitespace-nowrap rounded-full px-2.5 text-xs font-semibold ${styles}`}>
      {value ? formatStatus(value === "succeeded" ? "refunded" : value) : "Not refunded"}
    </span>
  );
}

function RefundDialog({
  transaction,
  reason,
  pending,
  onReasonChange,
  onOpenChange,
  onConfirm,
}) {
  if (!transaction) return null;
  const amount = transaction.paymentAmount;
  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!pending) onOpenChange(open);
      }}
    >
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-[60] bg-foreground/40 backdrop-blur-[2px]" />
        <Dialog.Viewport className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto p-4">
          <Dialog.Popup className="w-full max-w-lg rounded-2xl border border-border bg-card p-5 shadow-2xl outline-none sm:p-6">
            <Dialog.Title className="text-lg font-semibold text-foreground">
              Refund this payment?
            </Dialog.Title>
            <Dialog.Description className="mt-2 text-sm leading-6 text-muted-foreground">
              Confirm a full refund for this paid transaction.
            </Dialog.Description>
            <dl className="mt-4 grid gap-3 rounded-xl border border-border/70 bg-background/70 p-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs text-muted-foreground">Transaction ID</dt>
                <dd className="mt-1 break-all font-mono text-xs text-foreground">
                  {transaction.transactionId || transaction.paymentId}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Customer</dt>
                <dd className="mt-1 font-medium text-foreground">
                  {transaction.customer?.name || "Unknown customer"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Manager</dt>
                <dd className="mt-1 font-medium text-foreground">
                  {transaction.manager?.name || "Unknown manager"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Full refund amount</dt>
                <dd className="mt-1 font-semibold text-foreground">{formatCurrency(amount)}</dd>
              </div>
            </dl>
            <p className="mt-4 rounded-xl border border-amber-500/25 bg-amber-500/10 p-3 text-sm leading-5 text-amber-950 dark:text-amber-100">
              This refund will return the full amount to the customer’s original payment method.
            </p>
            <label className="mt-4 block text-sm font-medium text-foreground">
              Refund reason
              <select
                value={reason}
                onChange={(event) => onReasonChange(event.target.value)}
                disabled={pending}
                className="mt-2 min-h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground"
              >
                <option value="requested_by_customer">Requested by customer</option>
                <option value="duplicate">Duplicate payment</option>
                <option value="fraudulent">Fraudulent payment</option>
              </select>
            </label>
            <div className="mt-6 flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={pending}
              >
                Cancel
              </Button>
              <Button type="button" variant="destructive" onClick={onConfirm} disabled={pending}>
                {pending ? (
                  <><LoaderCircle size={15} className="animate-spin" aria-hidden="true" /> Processing…</>
                ) : "Confirm full refund"}
              </Button>
            </div>
          </Dialog.Popup>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function SummaryCard({ title, value, description, icon: Icon, loading, unavailable = false }) {
  return (
    <article className="rounded-2xl border border-border/80 bg-card p-4 shadow-sm sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-muted-foreground">{title}</p>
          {loading ? (
            <div className="mt-3 h-8 w-28 animate-pulse rounded bg-muted" />
          ) : (
            <p className="mt-2 text-2xl font-semibold tracking-tight text-foreground">
              {unavailable ? "Not tracked" : value}
            </p>
          )}
        </div>
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Icon size={19} aria-hidden="true" />
        </span>
      </div>
      <p className="mt-3 text-xs leading-5 text-muted-foreground">
        {unavailable ? "The current booking records do not track failed payment attempts." : description}
      </p>
    </article>
  );
}

function TransactionDetails({
  bookingId,
  state,
  loading,
  onClose,
  onRetry,
}) {
  useEffect(() => {
    if (!bookingId) return undefined;
    function closeOnEscape(event) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [bookingId, onClose]);

  if (!bookingId) return null;
  const transaction = state.result;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-5">
      <button
        type="button"
        aria-label="Close transaction details"
        className="absolute inset-0 bg-slate-950/45 backdrop-blur-[2px]"
        onClick={onClose}
      />
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-transaction-details-heading"
        className="relative max-h-[92vh] w-full overflow-y-auto rounded-t-3xl border border-border/80 bg-card p-5 shadow-2xl sm:max-w-2xl sm:rounded-3xl sm:p-6"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-primary">Payment record</p>
            <h2 id="admin-transaction-details-heading" className="mt-1 text-lg font-semibold text-foreground">
              Transaction details
            </h2>
          </div>
          <Button type="button" variant="ghost" size="icon" aria-label="Close" onClick={onClose}>
            <X size={17} aria-hidden="true" />
          </Button>
        </div>
        {loading ? (
          <div role="status" aria-label="Loading transaction details" className="mt-5 space-y-3">
            <div className="h-20 animate-pulse rounded-xl bg-muted" />
            <div className="h-36 animate-pulse rounded-xl bg-muted" />
          </div>
        ) : state.error ? (
          <div role="alert" className="mt-5 rounded-xl bg-destructive/5 p-4 text-sm text-destructive">
            <p>Transaction details could not be loaded: {state.error}</p>
            <Button type="button" variant="outline" className="mt-3" onClick={onRetry}>
              Retry
            </Button>
          </div>
        ) : transaction ? (
          <>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/70 bg-background/70 p-4">
          <div>
            <p className="text-xs text-muted-foreground">Payment status</p>
            <div className="mt-2"><PaymentStatus value={transaction.paymentStatus} /></div>
          </div>
          <div className="text-right">
            <p className="text-xs text-muted-foreground">Booking total</p>
            <p className="mt-1 text-xl font-semibold text-foreground">
              {formatCurrency(transaction.bookingAmount)}
            </p>
          </div>
        </div>

        <dl className="mt-4 grid gap-4 rounded-xl border border-border/70 p-4 sm:grid-cols-2">
          <div>
            <dt className="text-xs text-muted-foreground">Transaction ID</dt>
            <dd className="mt-1 break-all font-mono text-xs font-medium text-foreground">
              {transaction.transactionId || "Not recorded"}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Booking ID</dt>
            <dd className="mt-1 break-all font-mono text-xs font-medium text-foreground">
              {transaction.bookingId}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Payment method</dt>
            <dd className="mt-1 text-sm font-medium text-muted-foreground">
              {transaction.paymentMethod || "Not recorded"}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Payment date</dt>
            <dd className="mt-1 text-sm font-medium text-muted-foreground">
              {formatDate(transaction.paymentDate, true)}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Booking created</dt>
            <dd className="mt-1 text-sm font-medium text-foreground">
              {formatDate(transaction.createdAt, true)}
            </dd>
          </div>
        </dl>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <section className="rounded-xl border border-border/70 p-4">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <UserRound size={16} className="text-primary" aria-hidden="true" />
              Customer
            </h3>
            <p className="mt-3 text-sm font-medium text-foreground">
              {transaction.customer?.name || "Customer unavailable"}
            </p>
            <p className="mt-1 break-all text-xs text-muted-foreground">
              {transaction.customer?.email || "Contact unavailable"}
            </p>
          </section>
          <section className="rounded-xl border border-border/70 p-4">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <CreditCard size={16} className="text-primary" aria-hidden="true" />
              Package
            </h3>
            <p className="mt-3 text-sm font-medium text-foreground">
              {transaction.package?.name || "Package unavailable"}
            </p>
          </section>
        </div>
        <p className="mt-4 rounded-xl bg-muted/50 p-3 text-xs leading-5 text-muted-foreground">
        Payment status and gateway details are shown from the saved payment record; booking totals remain unchanged by refunds.
        </p>
          </>
        ) : null}
      </section>
    </div>
  );
}

export default function AdminTransactions() {
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [requestState, setRequestState] = useState({ key: null, result: null, error: "" });
  const [summaryReloadKey, setSummaryReloadKey] = useState(0);
  const [summaryState, setSummaryState] = useState({ key: null, result: null, error: "" });
  const [selectedBookingId, setSelectedBookingId] = useState(null);
  const [detailsReloadKey, setDetailsReloadKey] = useState(0);
  const [detailsState, setDetailsState] = useState({ key: null, result: null, error: "" });
  const [refundTransaction, setRefundTransaction] = useState(null);
  const [refundReason, setRefundReason] = useState("requested_by_customer");
  const [refundPendingId, setRefundPendingId] = useState(null);

  const requestKey = `${page}:${search}:${paymentStatus}:${reloadKey}`;
  const summaryKey = String(summaryReloadKey);
  const detailsKey = selectedBookingId
    ? `${selectedBookingId}:${detailsReloadKey}`
    : null;

  useEffect(() => {
    const controller = new AbortController();
    const query = new URLSearchParams({
      page: String(page),
      limit: String(PAGE_SIZE),
    });
    if (search) query.set("search", search);
    if (paymentStatus) query.set("paymentStatus", paymentStatus);

    apiRequest(`/admin/transactions?${query.toString()}`, {
      authenticated: true,
      signal: controller.signal,
    })
      .then((result) => {
        if (!isTransactionList(result)) {
          throw new Error("The CaterPro API returned invalid transaction data.");
        }
        setRequestState({ key: requestKey, result, error: "" });
      })
      .catch((requestError) => {
        if (!controller.signal.aborted) {
          setRequestState({
            key: requestKey,
            result: null,
            error: requestError.message || "Unable to load payment records.",
          });
        }
      });

    return () => controller.abort();
  }, [page, search, paymentStatus, reloadKey, requestKey]);

  useEffect(() => {
    const controller = new AbortController();
    apiRequest("/admin/transactions/summary", {
      authenticated: true,
      signal: controller.signal,
    })
      .then((result) => {
        if (!isTransactionSummary(result)) {
          throw new Error("The CaterPro API returned invalid payment summary data.");
        }
        setSummaryState({ key: summaryKey, result, error: "" });
      })
      .catch((requestError) => {
        if (!controller.signal.aborted) {
          setSummaryState({
            key: summaryKey,
            result: null,
            error: requestError.message || "Unable to load payment summary.",
          });
        }
      });
    return () => controller.abort();
  }, [summaryKey]);

  useEffect(() => {
    if (!selectedBookingId) return undefined;
    const controller = new AbortController();
    apiRequest(`/admin/transactions/${encodeURIComponent(selectedBookingId)}`, {
      authenticated: true,
      signal: controller.signal,
    })
      .then((result) => {
        if (!isTransaction(result)) {
          throw new Error("The CaterPro API returned invalid transaction details.");
        }
        setDetailsState({ key: detailsKey, result, error: "" });
      })
      .catch((requestError) => {
        if (!controller.signal.aborted) {
          setDetailsState({
            key: detailsKey,
            result: null,
            error: requestError.message || "Unable to load transaction details.",
          });
        }
      });
    return () => controller.abort();
  }, [selectedBookingId, detailsReloadKey, detailsKey]);

  const currentList = requestState.key === requestKey;
  const loading = !currentList;
  const listError = currentList ? requestState.error : "";
  const transactions = currentList ? requestState.result?.items || [] : [];
  const pagination = currentList ? requestState.result?.pagination : null;
  const currentSummary = summaryState.key === summaryKey;
  const summary = currentSummary ? summaryState.result : null;
  const summaryError = currentSummary ? summaryState.error : "";
  const currentDetails = detailsState.key === detailsKey;
  const transactionDetails = currentDetails
    ? detailsState
    : { result: null, error: "" };
  const detailsLoading = Boolean(selectedBookingId) && !currentDetails;

  function applyFilters(event) {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
    setSelectedBookingId(null);
  }

  function changeStatus(value) {
    setPage(1);
    setPaymentStatus(value);
    setSelectedBookingId(null);
  }

  function viewDetails(item) {
    setDetailsState({ key: null, result: null, error: "" });
    setDetailsReloadKey(0);
    setSelectedBookingId(item.bookingId);
  }

  async function submitRefund() {
    if (!refundTransaction?.paymentId || refundPendingId) return;
    const paymentId = refundTransaction.paymentId;
    setRefundPendingId(paymentId);
    try {
      const result = await apiRequest(
        `/admin/transactions/${encodeURIComponent(paymentId)}/refund`,
        {
          method: "POST",
          authenticated: true,
          body: { reason: refundReason },
        },
      );
      if (
        result?.paymentId !== paymentId ||
        !["pending", "succeeded", "failed"].includes(result.refundStatus)
      ) {
        throw new Error("The CaterPro API returned invalid refund data.");
      }
      if (result.refundStatus === "succeeded") {
        toast.success("Stripe confirmed the refund.");
      } else if (result.refundStatus === "failed") {
        toast.error("Stripe could not complete the refund.");
      } else {
        toast.success("Refund initiated. Payment status will update after Stripe confirms it.");
      }
      setRefundTransaction(null);
      setReloadKey((key) => key + 1);
      setSummaryReloadKey((key) => key + 1);
      if (selectedBookingId === refundTransaction.bookingId) {
        setDetailsReloadKey((key) => key + 1);
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "The refund could not be initiated.");
      setRefundTransaction(null);
      setReloadKey((key) => key + 1);
      setSummaryReloadKey((key) => key + 1);
    } finally {
      setRefundPendingId(null);
    }
  }

  function openRefund(item) {
    setRefundReason("requested_by_customer");
    setRefundTransaction(item);
  }

  function canRefund(item) {
    return item.paymentStatus === "paid"
      && Boolean(item.paymentId)
      && isNonNegativeNumber(item.paymentAmount)
      && !["pending", "succeeded"].includes(item.refundStatus)
      && (item.refundStatus !== "failed" || Boolean(item.stripeRefundId));
  }

  function showRefundAction(item) {
    return Boolean(item.paymentId)
      && isNonNegativeNumber(item.paymentAmount)
      && (
        item.paymentStatus === "paid"
        || ["pending", "succeeded"].includes(item.refundStatus)
      );
  }

  function refundActionDisabled(item) {
    return ["pending", "succeeded"].includes(item.refundStatus)
      || (item.refundStatus === "failed" && !item.stripeRefundId)
      || refundPendingId === item.paymentId;
  }

  function refundActionLabel(item) {
    if (refundPendingId === item.paymentId) return "Processing…";
    if (item.refundStatus === "pending") return "Refund pending";
    if (item.refundStatus === "succeeded") return "Refunded";
    if (item.refundStatus === "failed") {
      return item.stripeRefundId ? "Retry refund" : "Review in Stripe";
    }
    return "Refund";
  }

  return (
    <div className="space-y-7">
      <header>
        <nav aria-label="Breadcrumb" className="mb-3 text-xs text-muted-foreground">
          <ol className="flex items-center gap-2">
            <li>
              <Link href="/dashboard/admin" className="transition-colors hover:text-primary">
                Admin
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="font-medium text-foreground">Transactions</li>
          </ol>
        </nav>
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-primary">
          Administrator
        </p>
        <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          Transactions
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-base">
          Review recorded booking payment statuses, verified revenue, and available gateway transaction details.
        </p>
      </header>

      {summaryError && (
        <div role="alert" className="flex flex-col gap-3 rounded-2xl border border-destructive/20 bg-destructive/5 px-5 py-4 text-sm text-destructive sm:flex-row sm:items-center sm:justify-between">
          <p>Payment summary could not be loaded: {summaryError}</p>
          <Button type="button" variant="outline" onClick={() => setSummaryReloadKey((key) => key + 1)}>
            Retry summary
          </Button>
        </div>
      )}

      <section aria-label="Payment summary" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          title="Successful payments"
          value={summary?.totalSuccessfulPayments?.toLocaleString("en-BD") ?? "—"}
          description="Paid completed bookings, excluding successfully refunded payments."
          icon={Banknote}
          loading={!summary && !summaryError}
        />
        <SummaryCard
          title="Verified revenue"
          value={summary ? formatCurrency(summary.totalRevenue) : "—"}
          description="Verified revenue after successful refunds."
          icon={CircleDollarSign}
          loading={!summary && !summaryError}
        />
        <SummaryCard
          title="Pending payments"
          value={summary?.pendingPayments?.toLocaleString("en-BD") ?? "—"}
          description="Completed bookings currently marked as due."
          icon={Clock3}
          loading={!summary && !summaryError}
        />
        <SummaryCard
          title="Failed payments"
          value="Not tracked"
          description="The current booking records do not track failed payment attempts."
          icon={CircleAlert}
          unavailable
          loading={false}
        />
      </section>

      <section className="overflow-hidden rounded-3xl border border-border/80 bg-card shadow-sm">
        <div className="flex flex-col gap-4 border-b border-border/70 p-5 sm:px-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 className="font-semibold text-foreground">Payment records</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {pagination ? `${pagination.totalCount} records` : "Search booking payment records"}
            </p>
          </div>
          <form onSubmit={applyFilters} className="grid gap-3 sm:grid-cols-[minmax(14rem,1fr)_12rem_auto]">
            <label className="relative block">
              <span className="sr-only">Search by booking ID, customer, or package</span>
              <Search
                size={16}
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
              />
              <input
                type="search"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Search payments"
                className="min-h-10 w-full rounded-xl border border-border bg-background pl-9 pr-3 text-sm text-foreground outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring/50"
              />
            </label>
            <label>
              <span className="sr-only">Filter by payment status</span>
              <select
                value={paymentStatus}
                onChange={(event) => changeStatus(event.target.value)}
                className="min-h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground"
              >
                <option value="">All payment statuses</option>
                {paymentStatuses.map((status) => (
                  <option key={status} value={status}>{formatStatus(status)}</option>
                ))}
              </select>
            </label>
            <Button type="submit" className="min-h-10 gap-2">
              <Search size={15} aria-hidden="true" />
              Search
            </Button>
          </form>
        </div>

        {listError ? (
          <div role="alert" className="flex flex-col gap-3 px-5 py-8 text-sm text-destructive sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <p>Payment records could not be loaded: {listError}</p>
            <Button type="button" variant="outline" onClick={() => setReloadKey((key) => key + 1)}>
              Retry
            </Button>
          </div>
        ) : (
          <>
            <div className="hidden overflow-hidden md:block">
              <div className="overflow-x-auto">
              <table className="w-full min-w-[980px] table-fixed text-left text-sm">
                <thead className="bg-muted/50 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <th scope="col" className="px-2 py-3">Transaction ID</th>
                    <th scope="col" className="px-2 py-3">Customer</th>
                    <th scope="col" className="px-2 py-3">Catering manager</th>
                    <th scope="col" className="px-2 py-3 text-right">Amount</th>
                    <th scope="col" className="px-2 py-3">Payment status</th>
                    <th scope="col" className="px-2 py-3">Refund status</th>
                    <th scope="col" className="px-2 py-3">Transaction date</th>
                    <th scope="col" className="px-2 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody aria-busy={loading}>
                  {loading ? Array.from({ length: 5 }, (_, index) => (
                    <tr key={index} aria-hidden="true">
                      <td colSpan={8} className="px-5 py-4">
                        <div className="h-8 animate-pulse rounded bg-muted" />
                      </td>
                    </tr>
                  )) : transactions.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="px-5 py-12 text-center text-sm text-muted-foreground">
                        No payment records found.
                      </td>
                    </tr>
                  ) : transactions.map((item) => (
                    <tr key={item.bookingId} className="border-t border-border/70">
                      <td className="px-2 py-4">
                        <span
                          className="block truncate font-mono text-xs text-foreground"
                          title={item.transactionId || "Not recorded"}
                        >
                          {item.transactionId || "Not recorded"}
                        </span>
                      </td>
                      <td className="px-2 py-4">
                        <p className="max-w-48 truncate font-medium text-foreground">
                          {item.customer?.name || "Unknown customer"}
                        </p>
                        <p className="mt-0.5 max-w-48 truncate text-xs text-muted-foreground">
                          {item.customer?.email || "Contact unavailable"}
                        </p>
                      </td>
                      <td className="px-2 py-4">
                        <p className="max-w-40 truncate font-medium text-foreground">
                          {item.manager?.name || "Unknown manager"}
                        </p>
                      </td>
                      <td className="break-words px-2 py-4 text-right text-xs font-semibold text-foreground">
                        {formatCurrency(item.paymentAmount ?? item.bookingAmount)}
                      </td>
                      <td className="px-2 py-4"><PaymentStatus value={item.paymentStatus} /></td>
                      <td className="px-2 py-4"><RefundStatus value={item.refundStatus} /></td>
                      <td className="px-2 py-4 text-muted-foreground">
                        {formatDate(item.paymentDate)}
                      </td>
                      <td className="px-2 py-4 text-right">
                        <Button type="button" variant="ghost" size="sm" onClick={() => viewDetails(item)}>
                          Details
                        </Button>
                        {showRefundAction(item) && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="ml-1"
                            onClick={() => openRefund(item)}
                            disabled={refundActionDisabled(item)}
                          >
                            {refundPendingId === item.paymentId
                              ? <LoaderCircle size={14} className="animate-spin" aria-label="Refund loading" />
                              : refundActionLabel(item)}
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </div>
            </div>

            <div className="space-y-3 border-t border-border/70 p-4 md:hidden">
              {loading ? Array.from({ length: 4 }, (_, index) => (
                <div key={index} className="h-40 animate-pulse rounded-xl border border-border/70 bg-muted/50" />
              )) : transactions.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">No payment records found.</p>
              ) : transactions.map((item) => (
                <article key={item.bookingId} className="rounded-xl border border-border/70 bg-background/70 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate font-mono text-xs text-muted-foreground" title={item.transactionId || "Not recorded"}>
                        {item.transactionId || "Transaction ID not recorded"}
                      </p>
                      <h3 className="mt-1 truncate text-sm font-semibold text-foreground">
                        {item.package?.name || "Package unavailable"}
                      </h3>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <PaymentStatus value={item.paymentStatus} />
                      <RefundStatus value={item.refundStatus} />
                    </div>
                  </div>
                  <p className="mt-3 text-sm text-foreground">
                    {item.customer?.name || "Unknown customer"}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Manager: {item.manager?.name || "Unknown manager"}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {formatDate(item.paymentDate)}
                  </p>
                  <div className="mt-3 flex items-center justify-between gap-3">
                    <p className="text-sm font-semibold text-foreground">
                      {formatCurrency(item.paymentAmount ?? item.bookingAmount)}
                    </p>
                    <div className="flex gap-2">
                      <Button type="button" variant="outline" size="sm" onClick={() => viewDetails(item)}>
                        Details
                      </Button>
                      {showRefundAction(item) && (
                        <Button
                          type="button"
                          variant={canRefund(item) ? "destructive" : "outline"}
                          size="sm"
                          onClick={() => openRefund(item)}
                          disabled={refundActionDisabled(item)}
                        >
                          {refundActionLabel(item)}
                        </Button>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </>
        )}

        {!listError && pagination && pagination.totalPages > 0 && (
          <div className="flex items-center justify-between gap-4 border-t border-border px-5 py-4 sm:px-6">
            <p className="text-sm text-muted-foreground">
              Page {pagination.currentPage} of {pagination.totalPages}
            </p>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                disabled={loading || page <= 1}
              >
                <ChevronLeft size={15} aria-hidden="true" />
                Previous
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => setPage((current) => current + 1)}
                disabled={loading || page >= pagination.totalPages}
              >
                Next
                <ChevronRight size={15} aria-hidden="true" />
              </Button>
            </div>
          </div>
        )}
      </section>

      <TransactionDetails
        bookingId={selectedBookingId}
        state={transactionDetails}
        loading={detailsLoading}
        onClose={() => setSelectedBookingId(null)}
        onRetry={() => setDetailsReloadKey((key) => key + 1)}
      />
      <RefundDialog
        transaction={refundTransaction}
        reason={refundReason}
        pending={refundPendingId === refundTransaction?.paymentId}
        onReasonChange={setRefundReason}
        onOpenChange={(open) => {
          if (!open) setRefundTransaction(null);
        }}
        onConfirm={submitRefund}
      />
    </div>
  );
}
