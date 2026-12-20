import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Eye,
  MapPin,
  RefreshCw,
  ReceiptText,
  UsersRound,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { BookingStatusBadge } from "./dashboard-components";
import { PaymentStatusBadge } from "./customer-bookings";

const PAYMENT_STATUSES = ["pending", "paid", "failed", "cancelled", "refunded"];
const STATUS_STYLES = {
  pending: "bg-amber-500/15 text-amber-900 dark:text-amber-200",
  paid: "bg-emerald-500/10 text-emerald-800 dark:text-emerald-300",
  failed: "bg-destructive/10 text-destructive",
  cancelled: "bg-muted text-muted-foreground",
  refunded: "bg-sky-500/10 text-sky-800 dark:text-sky-300",
};
const PAYMENT_DATE_FORMATTER = new Intl.DateTimeFormat("en-BD", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "UTC",
});
const DATE_FORMATTER = new Intl.DateTimeFormat("en-BD", {
  dateStyle: "medium",
  timeZone: "UTC",
});
const CURRENCY_FORMATTERS = new Map();
const NUMBER_FORMATTER = new Intl.NumberFormat("en-BD");

export function formatPaymentStatus(status) {
  return PAYMENT_STATUSES.includes(status)
    ? status.charAt(0).toUpperCase() + status.slice(1)
    : "Unknown";
}

export function formatPaymentDate(value, { includeTime = true } = {}) {
  if (!value) return "Not available";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Not available";
  return (includeTime ? PAYMENT_DATE_FORMATTER : DATE_FORMATTER).format(date);
}

export function formatPaymentAmount(amount, currency) {
  if (!Number.isFinite(amount) || !/^[A-Z]{3}$/.test(currency)) return "Not available";
  let formatter = CURRENCY_FORMATTERS.get(currency);
  if (!formatter) {
    formatter = new Intl.NumberFormat("en-BD", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    });
    CURRENCY_FORMATTERS.set(currency, formatter);
  }
  return formatter.format(amount);
}

export function formatPaymentReference(value) {
  if (!value) return "Not recorded";
  if (value.length <= 16) return value;
  return `${value.slice(0, 8)}…${value.slice(-6)}`;
}

export function PaymentRecordStatusBadge({ status }) {
  return (
    <span
      className={`inline-flex min-h-7 items-center rounded-full px-2.5 text-xs font-semibold ${
        STATUS_STYLES[status] || "bg-muted text-muted-foreground"
      }`}
    >
      {formatPaymentStatus(status)}
    </span>
  );
}

function BookingLink({ bookingId, className = "" }) {
  if (!/^[a-f\d]{24}$/i.test(bookingId || "")) {
    return <span className="text-xs text-muted-foreground">Booking details unavailable</span>;
  }
  return (
    <Link
      href={`/dashboard/customer/bookings/${encodeURIComponent(bookingId)}`}
      className={`inline-flex min-h-8 items-center gap-1 text-xs font-semibold text-primary transition-colors hover:text-primary/75 ${className}`}
    >
      Booking details
      <ArrowRight size={13} aria-hidden="true" />
    </Link>
  );
}

function PaymentDetailsLink({ paymentId }) {
  return (
    <Link
      href={`/dashboard/customer/payments/${encodeURIComponent(paymentId)}`}
      aria-label={`View payment ${paymentId}`}
      className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border px-3 text-xs font-semibold text-foreground transition-colors hover:bg-muted"
    >
      <Eye size={14} aria-hidden="true" />
      Details
    </Link>
  );
}

function PaymentPackageSummary({ payment, compact = false }) {
  return (
    <div className="min-w-0">
      <p className="truncate text-sm font-semibold text-foreground">
        {payment.booking.packageName}
      </p>
      <p className="mt-1 break-all font-mono text-[11px] text-muted-foreground">
        Booking {payment.bookingId}
      </p>
      {!compact && (
        <>
          <p className="mt-1 text-xs text-muted-foreground">
            Event {formatPaymentDate(payment.booking.eventDate, { includeTime: false })}
          </p>
          <BookingLink bookingId={payment.bookingId} className="mt-1" />
        </>
      )}
    </div>
  );
}

function TransactionReference({ value }) {
  return (
    <span
      className="font-mono text-xs text-muted-foreground"
      aria-label={value ? `Transaction reference ${value}` : "Transaction reference not recorded"}
    >
      {formatPaymentReference(value)}
    </span>
  );
}

export function PaymentHistoryTable({ payments }) {
  return (
    <div className="hidden overflow-x-auto md:block">
      <table className="w-full min-w-[980px] text-left">
        <thead className="bg-muted/45 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
          <tr>
            <th scope="col" className="px-4 py-3">Payment</th>
            <th scope="col" className="px-4 py-3">Booking</th>
            <th scope="col" className="px-4 py-3 text-right">Amount</th>
            <th scope="col" className="px-4 py-3">Status</th>
            <th scope="col" className="px-4 py-3">Method / reference</th>
            <th scope="col" className="px-4 py-3">Payment date</th>
            <th scope="col" className="px-4 py-3"><span className="sr-only">Actions</span></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border/60">
          {payments.map((payment) => (
            <tr key={payment.paymentId} className="transition-colors hover:bg-muted/20">
              <td className="px-4 py-4">
                <Link
                  href={`/dashboard/customer/payments/${encodeURIComponent(payment.paymentId)}`}
                  className="break-all font-mono text-xs font-semibold text-primary hover:underline"
                  aria-label={`View payment ${payment.paymentId}`}
                >
                  {payment.paymentId}
                </Link>
              </td>
              <td className="max-w-56 px-4 py-4">
                <PaymentPackageSummary payment={payment} />
              </td>
              <td className="whitespace-nowrap px-4 py-4 text-right text-sm font-semibold tabular-nums text-foreground">
                {formatPaymentAmount(payment.amount, payment.currency)}
              </td>
              <td className="px-4 py-4">
                <PaymentRecordStatusBadge status={payment.paymentStatus} />
              </td>
              <td className="max-w-48 px-4 py-4">
                <p className="text-xs font-medium text-foreground">
                  {payment.paymentMethod || "Not recorded"}
                </p>
                <p className="mt-1 truncate">
                  <TransactionReference value={payment.transactionId} />
                </p>
              </td>
              <td className="whitespace-nowrap px-4 py-4 text-xs text-muted-foreground">
                {formatPaymentDate(payment.paymentDate)}
              </td>
              <td className="px-4 py-4">
                <PaymentDetailsLink paymentId={payment.paymentId} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function PaymentHistoryCards({ payments }) {
  return (
    <div className="space-y-3 p-3 md:hidden">
      {payments.map((payment) => (
        <article
          key={payment.paymentId}
          className="rounded-xl border border-border/70 bg-card p-4 shadow-sm"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                Payment ID
              </p>
              <Link
                href={`/dashboard/customer/payments/${encodeURIComponent(payment.paymentId)}`}
                className="mt-1 block break-all font-mono text-xs font-semibold text-primary hover:underline"
              >
                {payment.paymentId}
              </Link>
            </div>
            <PaymentRecordStatusBadge status={payment.paymentStatus} />
          </div>
          <div className="mt-4 flex items-start justify-between gap-3 border-t border-border/60 pt-3">
            <PaymentPackageSummary payment={payment} compact />
            <p className="shrink-0 text-right text-sm font-semibold tabular-nums text-foreground">
              {formatPaymentAmount(payment.amount, payment.currency)}
            </p>
          </div>
          <dl className="mt-4 grid grid-cols-2 gap-3 text-xs">
            <div className="min-w-0">
              <dt className="text-muted-foreground">Payment method</dt>
              <dd className="mt-1 break-words font-medium text-foreground">
                {payment.paymentMethod || "Not recorded"}
              </dd>
            </div>
            <div className="min-w-0">
              <dt className="text-muted-foreground">Transaction reference</dt>
              <dd className="mt-1 truncate">
                <TransactionReference value={payment.transactionId} />
              </dd>
            </div>
            <div className="col-span-2">
              <dt className="text-muted-foreground">Payment date</dt>
              <dd className="mt-1 font-medium text-foreground">
                {formatPaymentDate(payment.paymentDate)}
              </dd>
            </div>
          </dl>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-3">
            <BookingLink bookingId={payment.bookingId} />
            <PaymentDetailsLink paymentId={payment.paymentId} />
          </div>
        </article>
      ))}
    </div>
  );
}

export function PaymentHistorySkeleton() {
  return (
    <div aria-label="Loading payment history" aria-busy="true">
      <div className="hidden space-y-3 rounded-2xl border border-border/75 bg-card p-5 md:block">
        {[0, 1, 2, 3, 4].map((row) => (
          <div key={row} className="h-16 animate-pulse rounded-xl bg-muted/70" />
        ))}
      </div>
      <div className="space-y-3 md:hidden">
        {[0, 1, 2].map((card) => (
          <div key={card} className="h-56 animate-pulse rounded-2xl border border-border/75 bg-card" />
        ))}
      </div>
    </div>
  );
}

export function PaymentHistoryEmptyState({ filtered, onClear }) {
  return (
    <div className="rounded-2xl border border-border/75 bg-card px-5 py-14 text-center shadow-sm sm:px-8">
      <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-primary/8 text-primary">
        <ReceiptText size={22} aria-hidden="true" />
      </span>
      <h2 className="mt-4 text-base font-semibold text-foreground">
        {filtered ? "No payments match these filters" : "No payment records yet"}
      </h2>
      <p className="mx-auto mt-1 max-w-sm text-sm leading-6 text-muted-foreground">
        {filtered
          ? "Try a different status, date range, or search term."
          : "Payment attempts for your bookings will appear here."}
      </p>
      {filtered ? (
        <Button type="button" variant="outline" onClick={onClear} className="mt-5">
          Clear filters
        </Button>
      ) : (
        <Link
          href="/dashboard/customer/bookings"
          className="mt-5 inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/85"
        >
          View bookings
          <ArrowRight size={15} aria-hidden="true" />
        </Link>
      )}
    </div>
  );
}

export function PaymentHistoryError({ message, onRetry }) {
  return (
    <div
      role="alert"
      className="flex flex-col gap-4 rounded-2xl border border-destructive/25 bg-destructive/5 p-5 sm:flex-row sm:items-center sm:justify-between"
    >
      <div>
        <h2 className="text-sm font-semibold text-foreground">Payment history couldn&apos;t load</h2>
        <p className="mt-1 text-sm leading-5 text-muted-foreground">{message}</p>
      </div>
      <Button type="button" variant="outline" onClick={onRetry} className="gap-2">
        <RefreshCw size={15} aria-hidden="true" />
        Retry
      </Button>
    </div>
  );
}

export function PaymentHistoryPagination({ pagination, onPageChange }) {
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
        <span className="font-semibold text-foreground">{NUMBER_FORMATTER.format(pagination.totalCount)}</span> payments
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

export function PaymentDetailsNotFound() {
  return (
    <div className="rounded-2xl border border-border/75 bg-card px-5 py-14 text-center shadow-sm sm:px-8">
      <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
        <CreditCard size={22} aria-hidden="true" />
      </span>
      <h1 className="mt-4 text-xl font-semibold text-foreground">Payment not found</h1>
      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted-foreground">
        This payment may be unavailable or may not belong to your account.
      </p>
      <Link
        href="/dashboard/customer/payments"
        className="mt-5 inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/85"
      >
        <ArrowLeft size={15} aria-hidden="true" />
        Return to payment history
      </Link>
    </div>
  );
}

export function PaymentDetailsSkeleton() {
  return (
    <div aria-label="Loading payment details" aria-busy="true" className="space-y-5">
      <div className="h-28 animate-pulse rounded-2xl bg-card" />
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="h-64 animate-pulse rounded-2xl bg-card" />
        <div className="h-64 animate-pulse rounded-2xl bg-card" />
      </div>
    </div>
  );
}

export function PaymentDetailsError({ message, onRetry }) {
  return (
    <div
      role="alert"
      className="flex flex-col gap-4 rounded-2xl border border-destructive/25 bg-destructive/5 p-5 sm:flex-row sm:items-center sm:justify-between"
    >
      <div>
        <h1 className="text-base font-semibold text-foreground">Payment details couldn&apos;t load</h1>
        <p className="mt-1 text-sm leading-6 text-muted-foreground">{message}</p>
      </div>
      <Button type="button" variant="outline" onClick={onRetry} className="gap-2">
        <RefreshCw size={15} aria-hidden="true" />
        Retry
      </Button>
    </div>
  );
}

export function PaymentBookingSummary({ booking, bookingId }) {
  return (
    <section
      className="rounded-2xl border border-border/75 bg-card p-5 shadow-sm sm:p-6"
      aria-labelledby="related-booking-title"
    >
      <h2 id="related-booking-title" className="text-base font-semibold text-foreground">
        Related booking
      </h2>
      <p className="mt-3 text-lg font-semibold text-foreground">{booking.packageName}</p>
      <p className="mt-1 break-all font-mono text-xs text-muted-foreground">
        Booking ID: {bookingId}
      </p>
      <dl className="mt-5 grid gap-4 sm:grid-cols-2">
        <div>
          <dt className="text-xs text-muted-foreground">Booking total</dt>
          <dd className="mt-1 text-sm font-semibold tabular-nums text-foreground">
            {formatPaymentAmount(booking.totalAmount, "BDT")}
          </dd>
        </div>
        <div className="flex items-start gap-3">
          <CalendarDays size={17} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
          <div>
            <dt className="text-xs text-muted-foreground">Event date</dt>
            <dd className="mt-1 text-sm font-semibold text-foreground">
              {formatPaymentDate(booking.eventDate, { includeTime: false })}
            </dd>
          </div>
        </div>
        <div className="flex items-start gap-3">
          <UsersRound size={17} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
          <div>
            <dt className="text-xs text-muted-foreground">Guest count</dt>
            <dd className="mt-1 text-sm font-semibold text-foreground">
              {NUMBER_FORMATTER.format(booking.guestCount)}
            </dd>
          </div>
        </div>
        <div className="flex items-start gap-3 sm:col-span-2">
          <MapPin size={17} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
          <div>
            <dt className="text-xs text-muted-foreground">Event location</dt>
            <dd className="mt-1 break-words text-sm font-semibold text-foreground">
              {booking.eventLocation || "Not provided"}
            </dd>
          </div>
        </div>
      </dl>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-4">
        <div className="flex flex-wrap gap-2">
          <BookingStatusBadge status={booking.bookingStatus} />
          <PaymentStatusBadge status={booking.paymentStatus} />
        </div>
        <BookingLink bookingId={bookingId} />
      </div>
    </section>
  );
}
