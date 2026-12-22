"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock3,
  CreditCard,
  ImageOff,
  MapPin,
  RefreshCw,
  UsersRound,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import { ApiError, apiRequest } from "@/lib/api-client";
import { BookingStatusBadge } from "./dashboard-components";

const PAGE_SIZE = 20;
const DEFAULT_FILTERS = {
  bookingStatus: "",
  paymentStatus: "",
  eventDateFrom: "",
  eventDateTo: "",
  sort: "event_date_asc",
};
const BOOKING_STATUSES = [
  "pending",
  "confirmed",
  "rejected",
  "completed",
  "cancelled",
];
const PAYMENT_STATUSES = ["not_due", "due", "paid"];
const numberFormatter = new Intl.NumberFormat("en-BD");
const currencyFormatter = new Intl.NumberFormat("en-BD", {
  style: "currency",
  currency: "BDT",
  maximumFractionDigits: 2,
});
const dateFormatter = new Intl.DateTimeFormat("en-BD", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

const paymentStatusStyles = {
  not_due: "bg-muted text-muted-foreground",
  due: "bg-amber-500/15 text-amber-900 dark:text-amber-200",
  paid: "bg-emerald-500/10 text-emerald-800 dark:text-emerald-300",
};

function formatStatus(status) {
  return status.replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function formatDate(value) {
  if (!value) return "Date unavailable";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Date unavailable" : dateFormatter.format(date);
}

function isNonNegativeNumber(value) {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

function isBookingItem(booking) {
  return booking !== null
    && typeof booking === "object"
    && typeof booking.id === "string"
    && booking.package !== null
    && typeof booking.package === "object"
    && typeof booking.package.name === "string"
    && Array.isArray(booking.package.images)
    && booking.package.images.every((image) => typeof image === "string")
    && typeof booking.eventDate === "string"
    && (booking.eventLocation === undefined || typeof booking.eventLocation === "string")
    && Number.isInteger(booking.guestCount)
    && isNonNegativeNumber(booking.totalPrice)
    && BOOKING_STATUSES.includes(booking.bookingStatus)
    && PAYMENT_STATUSES.includes(booking.paymentStatus)
    && (booking.createdAt === null || typeof booking.createdAt === "string");
}

function isBookingList(value) {
  return value !== null
    && typeof value === "object"
    && Array.isArray(value.items)
    && value.items.every(isBookingItem)
    && value.pagination !== null
    && typeof value.pagination === "object"
    && Number.isInteger(value.pagination.totalCount)
    && value.pagination.totalCount >= 0
    && Number.isInteger(value.pagination.currentPage)
    && value.pagination.currentPage >= 1
    && Number.isInteger(value.pagination.totalPages)
    && value.pagination.totalPages >= 0
    && Number.isInteger(value.pagination.pageSize)
    && value.pagination.pageSize >= 1;
}

function getPackageImage(images) {
  const image = images.find((value) => value);
  if (!image) return null;
  try {
    const url = new URL(image);
    return url.protocol === "http:" || url.protocol === "https:" ? url.href : null;
  } catch {
    return null;
  }
}

export function isCancellableCustomerBooking(booking) {
  return (booking.bookingStatus === "pending" || booking.bookingStatus === "confirmed")
    && booking.paymentStatus !== "paid"
    && new Date(booking.eventDate).getTime() > Date.now();
}

export function PaymentStatusBadge({ status }) {
  return (
    <span className={`inline-flex min-h-7 items-center whitespace-nowrap rounded-full px-2.5 text-xs font-semibold ${paymentStatusStyles[status]}`}>
      {formatStatus(status)}
    </span>
  );
}

function PackageImage({ booking, className = "" }) {
  const image = getPackageImage(booking.package.images);

  return (
    <div
      className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded-xl bg-muted text-muted-foreground ${className}`}
      role="img"
      aria-label={image
        ? `${booking.package.name} package`
        : `No image available for ${booking.package.name}`}
    >
      {image ? (
        <span
          aria-hidden="true"
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: `url("${image}")` }}
        />
      ) : (
        <ImageOff size={18} strokeWidth={1.6} aria-hidden="true" />
      )}
    </div>
  );
}

function BookingActions({ booking, onCancel, cancelPending }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Link
        href={`/dashboard/customer/bookings/${encodeURIComponent(booking.id)}`}
        className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold text-primary transition-colors hover:bg-primary/8 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        View details
        <ChevronRight size={14} aria-hidden="true" />
      </Link>
      {isCancellableCustomerBooking(booking) && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => onCancel(booking)}
          disabled={cancelPending}
          className="text-xs text-destructive hover:bg-destructive/8 hover:text-destructive"
        >
          Cancel
        </Button>
      )}
    </div>
  );
}

export function BookingTable({ bookings, onCancel, cancelPendingId }) {
  return (
    <div className="hidden md:block">
      <table className="w-full table-fixed border-collapse text-left text-sm">
        <thead>
          <tr className="bg-muted/35 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
            <th scope="col" className="px-2 py-2.5">Package &amp; booking ID</th>
            <th scope="col" className="px-2 py-2.5">Event date &amp; location</th>
            <th scope="col" className="hidden px-2 py-2.5 text-right 2xl:table-cell">Guests</th>
            <th scope="col" className="px-2 py-2.5 text-right">Total amount</th>
            <th scope="col" className="px-2 py-2.5">Booking status</th>
            <th scope="col" className="px-2 py-2.5">Payment status</th>
            <th scope="col" className="hidden px-2 py-2.5 2xl:table-cell">Created</th>
            <th scope="col" className="px-2 py-2.5"><span className="sr-only">Actions</span></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border/60">
          {bookings.map((booking) => (
            <tr key={booking.id} className="align-middle transition-colors hover:bg-muted/20">
              <th scope="row" className="px-2 py-3 font-normal">
                <div className="flex min-w-0 items-center gap-2">
                  <PackageImage booking={booking} className="size-10" />
                  <div className="min-w-0">
                    <p className="max-w-48 truncate font-semibold text-foreground">{booking.package.name}</p>
                    <code className="mt-1 block max-w-48 truncate text-[11px] text-muted-foreground" title={booking.id}>
                      {booking.id}
                    </code>
                  </div>
                </div>
              </th>
              <td className="min-w-0 px-2 py-3">
                <p className="truncate font-medium text-foreground">{formatDate(booking.eventDate)}</p>
                <p className="mt-1 truncate text-xs text-muted-foreground" title={booking.eventLocation}>
                  {booking.eventLocation || "Location unavailable"}
                </p>
              </td>
              <td className="hidden whitespace-nowrap px-2 py-3 text-right tabular-nums text-muted-foreground 2xl:table-cell">
                {numberFormatter.format(booking.guestCount)}
              </td>
              <td className="break-words px-2 py-3 text-right text-xs font-semibold tabular-nums text-foreground">
                {currencyFormatter.format(booking.totalPrice)}
              </td>
              <td className="px-2 py-3"><BookingStatusBadge status={booking.bookingStatus} /></td>
              <td className="px-2 py-3"><PaymentStatusBadge status={booking.paymentStatus} /></td>
              <td className="hidden whitespace-nowrap px-2 py-3 text-muted-foreground 2xl:table-cell">
                {formatDate(booking.createdAt)}
              </td>
              <td className="px-2 py-3">
                <BookingActions
                  booking={booking}
                  onCancel={onCancel}
                  cancelPending={cancelPendingId === booking.id}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function BookingCard({ booking, onCancel, cancelPendingId }) {
  return (
    <article className="space-y-4 rounded-2xl border border-border/75 bg-card p-4 shadow-sm sm:p-5">
      <div className="flex items-start gap-3">
        <PackageImage booking={booking} className="size-16 sm:size-[4.5rem]" />
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-sm font-semibold text-foreground">{booking.package.name}</h2>
          <code className="mt-1 block break-all text-[11px] leading-5 text-muted-foreground">
            {booking.id}
          </code>
        </div>
        <span className="shrink-0 text-sm font-semibold tabular-nums text-foreground">
          {currencyFormatter.format(booking.totalPrice)}
        </span>
      </div>

      <dl className="grid grid-cols-2 gap-x-3 gap-y-4 border-y border-border/60 py-4">
        <div>
          <dt className="text-[11px] text-muted-foreground">Event date</dt>
          <dd className="mt-1 flex items-center gap-1.5 text-xs font-medium text-foreground">
            <CalendarDays size={13} className="shrink-0 text-primary" aria-hidden="true" />
            {formatDate(booking.eventDate)}
          </dd>
        </div>
        <div>
          <dt className="text-[11px] text-muted-foreground">Guests</dt>
          <dd className="mt-1 flex items-center gap-1.5 text-xs font-medium text-foreground">
            <UsersRound size={13} className="shrink-0 text-primary" aria-hidden="true" />
            {numberFormatter.format(booking.guestCount)}
          </dd>
        </div>
        <div className="col-span-2 min-w-0">
          <dt className="text-[11px] text-muted-foreground">Event location</dt>
          <dd className="mt-1 flex min-w-0 items-start gap-1.5 text-xs font-medium text-foreground">
            <MapPin size={13} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
            <span className="break-words">{booking.eventLocation || "Location unavailable"}</span>
          </dd>
        </div>
        <div>
          <dt className="text-[11px] text-muted-foreground">Created</dt>
          <dd className="mt-1 flex items-center gap-1.5 text-xs font-medium text-foreground">
            <Clock3 size={13} className="shrink-0 text-primary" aria-hidden="true" />
            {formatDate(booking.createdAt)}
          </dd>
        </div>
      </dl>

      <div className="flex flex-wrap items-center gap-2">
        <BookingStatusBadge status={booking.bookingStatus} />
        <PaymentStatusBadge status={booking.paymentStatus} />
      </div>

      <BookingActions
        booking={booking}
        onCancel={onCancel}
        cancelPending={cancelPendingId === booking.id}
      />
    </article>
  );
}

export function BookingFilters({
  value,
  onChange,
  onApply,
  onClear,
  hasActiveFilters,
  dateError,
}) {
  return (
    <form
      onSubmit={onApply}
      className="rounded-2xl border border-border/75 bg-card p-4 shadow-sm sm:p-5"
      aria-label="Filter bookings"
    >
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <label className="text-xs font-medium text-muted-foreground">
          Booking status
          <select
            value={value.bookingStatus}
            onChange={(event) => onChange("bookingStatus", event.target.value)}
            className="mt-1.5 min-h-11 w-full rounded-xl border border-input bg-background px-3 text-sm text-foreground outline-none transition focus:border-ring focus:ring-3 focus:ring-ring/15"
          >
            <option value="">All statuses</option>
            {BOOKING_STATUSES.map((status) => (
              <option key={status} value={status}>{formatStatus(status)}</option>
            ))}
          </select>
        </label>

        <label className="text-xs font-medium text-muted-foreground">
          Payment status
          <select
            value={value.paymentStatus}
            onChange={(event) => onChange("paymentStatus", event.target.value)}
            className="mt-1.5 min-h-11 w-full rounded-xl border border-input bg-background px-3 text-sm text-foreground outline-none transition focus:border-ring focus:ring-3 focus:ring-ring/15"
          >
            <option value="">All payments</option>
            {PAYMENT_STATUSES.map((status) => (
              <option key={status} value={status}>{formatStatus(status)}</option>
            ))}
          </select>
        </label>

        <label className="text-xs font-medium text-muted-foreground">
          Event date from
          <input
            type="date"
            value={value.eventDateFrom}
            onChange={(event) => onChange("eventDateFrom", event.target.value)}
            className="mt-1.5 min-h-11 w-full rounded-xl border border-input bg-background px-3 text-sm text-foreground outline-none transition focus:border-ring focus:ring-3 focus:ring-ring/15"
          />
        </label>

        <label className="text-xs font-medium text-muted-foreground">
          Event date to
          <input
            type="date"
            value={value.eventDateTo}
            onChange={(event) => onChange("eventDateTo", event.target.value)}
            className="mt-1.5 min-h-11 w-full rounded-xl border border-input bg-background px-3 text-sm text-foreground outline-none transition focus:border-ring focus:ring-3 focus:ring-ring/15"
          />
        </label>

        <label className="text-xs font-medium text-muted-foreground">
          Sort by event date
          <select
            value={value.sort}
            onChange={(event) => onChange("sort", event.target.value)}
            className="mt-1.5 min-h-11 w-full rounded-xl border border-input bg-background px-3 text-sm text-foreground outline-none transition focus:border-ring focus:ring-3 focus:ring-ring/15"
          >
            <option value="event_date_asc">Soonest first</option>
            <option value="event_date_desc">Latest first</option>
          </select>
        </label>
      </div>

      {dateError && <p role="alert" className="mt-3 text-xs text-destructive">{dateError}</p>}

      <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-border/60 pt-4">
        {hasActiveFilters && (
          <Button type="button" variant="ghost" onClick={onClear} className="gap-1.5">
            <X size={15} aria-hidden="true" />
            Clear filters
          </Button>
        )}
        <Button type="submit" disabled={Boolean(dateError)} className="gap-1.5">
          Apply filters
          <ChevronDown size={15} aria-hidden="true" />
        </Button>
      </div>
    </form>
  );
}

export function BookingListSkeleton() {
  return (
    <div aria-label="Loading bookings" aria-busy="true">
      <div className="hidden space-y-3 rounded-2xl border border-border/75 bg-card p-5 md:block">
        {[0, 1, 2, 3, 4].map((row) => (
          <div key={row} className="h-16 animate-pulse rounded-xl bg-muted/70" />
        ))}
      </div>
      <div className="space-y-3 md:hidden">
        {[0, 1, 2].map((card) => (
          <div key={card} className="h-64 animate-pulse rounded-2xl border border-border/75 bg-card" />
        ))}
      </div>
    </div>
  );
}

export function BookingEmptyState({ filtered, onClear }) {
  return (
    <div className="rounded-2xl border border-border/75 bg-card px-5 py-14 text-center shadow-sm sm:px-8">
      <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-primary/8 text-primary">
        <CalendarDays size={22} aria-hidden="true" />
      </span>
      <h2 className="mt-4 text-base font-semibold text-foreground">
        {filtered ? "No bookings match these filters" : "No bookings yet"}
      </h2>
      <p className="mx-auto mt-1 max-w-sm text-sm leading-6 text-muted-foreground">
        {filtered
          ? "Try a different status or date range to find your booking."
          : "Your catering plans will appear here after you request a package."}
      </p>
      <div className="mt-5 flex flex-wrap justify-center gap-2">
        {filtered && (
          <Button type="button" variant="outline" onClick={onClear}>
            Clear filters
          </Button>
        )}
        <Link
          href="/dashboard/customer/packages"
          className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/85"
        >
          Explore packages
          <ArrowRight size={15} aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}

export function CancelBookingDialog({
  booking,
  pending,
  onOpenChange,
  onConfirm,
}) {
  return (
    <ConfirmDialog
      open={Boolean(booking)}
      title="Cancel this booking?"
      description={booking
        ? `Cancel your ${booking.package.name} booking for ${formatDate(booking.eventDate)}? This action can't be undone.`
        : ""}
      confirmLabel="Cancel booking"
      cancelLabel="Keep booking"
      pendingLabel="Cancelling…"
      destructive
      pending={pending}
      onOpenChange={onOpenChange}
      onConfirm={onConfirm}
    />
  );
}

function BookingPagination({ pagination, onPageChange }) {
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
        <span className="font-semibold text-foreground">{numberFormatter.format(pagination.totalCount)}</span> bookings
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

export default function BookingList() {
  const router = useRouter();
  const [bookings, setBookings] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [draftFilters, setDraftFilters] = useState(DEFAULT_FILTERS);
  const [page, setPage] = useState(1);
  const [loadState, setLoadState] = useState({ status: "loading", message: "" });
  const [retryCount, setRetryCount] = useState(0);
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [cancelPendingId, setCancelPendingId] = useState(null);
  const [dateError, setDateError] = useState("");

  const hasActiveFilters = useMemo(
    () => Boolean(
      filters.bookingStatus
      || filters.paymentStatus
      || filters.eventDateFrom
      || filters.eventDateTo,
    ),
    [filters],
  );

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({
      page: String(page),
      limit: String(PAGE_SIZE),
      sort: filters.sort,
    });
    if (filters.bookingStatus) params.set("bookingStatus", filters.bookingStatus);
    if (filters.paymentStatus) params.set("paymentStatus", filters.paymentStatus);
    if (filters.eventDateFrom) params.set("eventDateFrom", filters.eventDateFrom);
    if (filters.eventDateTo) params.set("eventDateTo", filters.eventDateTo);

    async function loadBookings() {
      setLoadState({ status: "loading", message: "" });
      try {
        const result = await apiRequest(`/customer/bookings?${params.toString()}`, {
          authenticated: true,
          signal: controller.signal,
        });
        if (!isBookingList(result)) {
          throw new ApiError("The CaterPro API returned invalid booking list data.");
        }

        const lastPage = Math.max(result.pagination.totalPages, 1);
        if (page > lastPage) {
          setPage(lastPage);
          return;
        }

        setBookings(result.items);
        setPagination(result.pagination);
        setLoadState({ status: "success", message: "" });
      } catch (error) {
        if (error?.name === "AbortError" || controller.signal.aborted) return;
        if (error instanceof ApiError && error.status === 401) {
          toast.error("Your sign-in has expired. Please sign in again.");
          router.push(
            `/login?returnTo=${encodeURIComponent("/dashboard/customer/bookings")}`,
          );
          return;
        }
        setLoadState({
          status: "error",
          message: error instanceof Error ? error.message : "Unable to load your bookings.",
        });
      }
    }

    loadBookings();
    return () => controller.abort();
  }, [filters, page, retryCount, router]);

  function updateDraftFilter(key, value) {
    setDraftFilters((current) => ({ ...current, [key]: value }));
    setDateError("");
  }

  function applyFilters(event) {
    event.preventDefault();
    if (
      draftFilters.eventDateFrom
      && draftFilters.eventDateTo
      && draftFilters.eventDateFrom > draftFilters.eventDateTo
    ) {
      setDateError("The end date must be on or after the start date.");
      return;
    }
    setDateError("");
    setPage(1);
    setFilters({ ...draftFilters });
  }

  function clearFilters() {
    setDraftFilters(DEFAULT_FILTERS);
    setFilters(DEFAULT_FILTERS);
    setDateError("");
    setPage(1);
  }

  function retryLoading() {
    setLoadState({ status: "loading", message: "" });
    setRetryCount((count) => count + 1);
  }

  async function cancelBooking() {
    if (!selectedBooking || cancelPendingId) return;

    const booking = selectedBooking;
    setCancelPendingId(booking.id);
    try {
      await apiRequest(
        `/customer/bookings/${encodeURIComponent(booking.id)}/cancel`,
        { method: "PATCH", authenticated: true },
      );
      setSelectedBooking(null);
      toast.success("Booking cancelled.");
      setRetryCount((count) => count + 1);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        toast.error("Your sign-in has expired. Please sign in again.");
        router.push(
          `/login?returnTo=${encodeURIComponent("/dashboard/customer/bookings")}`,
        );
        return;
      }
      toast.error(error instanceof Error ? error.message : "Unable to cancel this booking.");
    } finally {
      setCancelPendingId(null);
    }
  }

  return (
    <div className="space-y-6 sm:space-y-7">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-primary">
            Customer workspace
          </p>
          <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            My bookings
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-base">
            Review your event plans, keep an eye on payment status, and manage eligible requests.
          </p>
        </div>
        <Link
          href="/dashboard/customer"
          className="inline-flex min-h-10 items-center gap-2 self-start rounded-xl border border-border bg-card px-4 text-sm font-semibold text-foreground transition-colors hover:bg-muted"
        >
          <ArrowLeft size={15} aria-hidden="true" />
          Dashboard
        </Link>
      </header>

      <BookingFilters
        value={draftFilters}
        onChange={updateDraftFilter}
        onApply={applyFilters}
        onClear={clearFilters}
        hasActiveFilters={hasActiveFilters}
        dateError={dateError}
      />

      {loadState.status === "loading" && <BookingListSkeleton />}

      {loadState.status === "error" && (
        <div
          role="alert"
          className="flex flex-col gap-4 rounded-2xl border border-destructive/25 bg-destructive/5 p-5 sm:flex-row sm:items-center sm:justify-between"
        >
          <div>
            <h2 className="text-sm font-semibold text-foreground">Bookings couldn&apos;t load</h2>
            <p className="mt-1 text-sm leading-5 text-muted-foreground">{loadState.message}</p>
          </div>
          <Button type="button" variant="outline" onClick={retryLoading} className="gap-2">
            <RefreshCw size={15} aria-hidden="true" />
            Retry
          </Button>
        </div>
      )}

      {loadState.status === "success" && pagination && (
        bookings.length === 0 ? (
          <BookingEmptyState filtered={hasActiveFilters} onClear={clearFilters} />
        ) : (
          <section
            className="overflow-hidden rounded-2xl border border-border/75 bg-card shadow-[0_8px_28px_rgba(29,48,36,0.035)]"
            aria-label="Customer bookings"
          >
            <BookingTable
              bookings={bookings}
              onCancel={setSelectedBooking}
              cancelPendingId={cancelPendingId}
            />
            <div className="space-y-3 p-3 md:hidden">
              {bookings.map((booking) => (
                <BookingCard
                  key={booking.id}
                  booking={booking}
                  onCancel={setSelectedBooking}
                  cancelPendingId={cancelPendingId}
                />
              ))}
            </div>
            <BookingPagination pagination={pagination} onPageChange={setPage} />
          </section>
        )
      )}

      <CancelBookingDialog
        booking={selectedBooking}
        pending={Boolean(selectedBooking && cancelPendingId === selectedBooking.id)}
        onOpenChange={(open) => {
          if (!open) setSelectedBooking(null);
        }}
        onConfirm={cancelBooking}
      />
    </div>
  );
}
