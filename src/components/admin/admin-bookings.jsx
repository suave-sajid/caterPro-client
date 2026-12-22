"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Search,
  UserRound,
  Utensils,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { apiRequest } from "@/lib/api-client";

const PAGE_SIZE = 20;
const NEW_BOOKING_WINDOW_MS = 24 * 60 * 60 * 1000;
const bookingStatuses = ["pending", "confirmed", "rejected", "completed", "cancelled"];
const paymentStatuses = ["not_due", "due", "paid"];

const currencyFormatter = new Intl.NumberFormat("en-BD", {
  style: "currency",
  currency: "BDT",
  maximumFractionDigits: 2,
});

function isNonNegativeInteger(value) {
  return Number.isInteger(value) && value >= 0;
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

function isPackage(value) {
  return (
    value === null ||
    (typeof value === "object" &&
      typeof value.id === "string" &&
      (typeof value.name === "string" || value.name === null) &&
      Array.isArray(value.images) &&
      value.images.every((image) => typeof image === "string") &&
      (value.pricePerPerson === null ||
        (typeof value.pricePerPerson === "number" &&
          Number.isFinite(value.pricePerPerson))))
  );
}

function isBooking(value) {
  return (
    value !== null &&
    typeof value === "object" &&
    typeof value.id === "string" &&
    isParticipant(value.customer) &&
    isParticipant(value.manager) &&
    isPackage(value.package) &&
    typeof value.eventDate === "string" &&
    typeof value.eventLocation === "string" &&
    Number.isInteger(value.guestCount) &&
    typeof value.totalPrice === "number" &&
    Number.isFinite(value.totalPrice) &&
    bookingStatuses.includes(value.bookingStatus) &&
    paymentStatuses.includes(value.paymentStatus) &&
    (typeof value.createdAt === "string" || value.createdAt === null) &&
    typeof value.specialRequests === "string"
  );
}

function isPagination(value) {
  return (
    value !== null &&
    typeof value === "object" &&
    isNonNegativeInteger(value.totalCount) &&
    Number.isInteger(value.currentPage) &&
    Number.isInteger(value.totalPages) &&
    Number.isInteger(value.pageSize)
  );
}

function isBookingList(value) {
  return (
    value !== null &&
    typeof value === "object" &&
    Array.isArray(value.items) &&
    value.items.every(isBooking) &&
    isPagination(value.pagination)
  );
}

function formatDate(value, includeTime = false) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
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
      : {
          day: "numeric",
          month: "short",
          year: "numeric",
          timeZone: "UTC",
        },
  ).format(date);
}

function formatStatus(value) {
  return value
    .split(/[_-]/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function formatCurrency(value) {
  return currencyFormatter.format(value);
}

function isNewBooking(createdAt, now = Date.now()) {
  if (!createdAt) return false;
  const createdTime = Date.parse(createdAt);
  const age = now - createdTime;
  return Number.isFinite(createdTime) && age >= 0 && age <= NEW_BOOKING_WINDOW_MS;
}

function StatusBadge({ value, payment = false }) {
  const tone = payment
    ? value === "paid"
      ? "bg-primary/10 text-primary"
      : value === "due"
        ? "bg-destructive/10 text-destructive"
        : "bg-muted text-muted-foreground"
    : value === "completed" || value === "confirmed"
      ? "bg-primary/10 text-primary"
      : value === "rejected" || value === "cancelled"
        ? "bg-destructive/10 text-destructive"
        : "bg-amber-500/15 text-amber-900 dark:text-amber-200";

  return (
    <span className={`inline-flex min-h-7 items-center rounded-full px-2.5 text-xs font-semibold ${tone}`}>
      {formatStatus(value)}
    </span>
  );
}

function NewBookingTag() {
  return (
    <span className="inline-flex min-h-6 items-center rounded-full bg-sky-500/10 px-2 text-[11px] font-semibold text-sky-700 dark:text-sky-300">
      New
    </span>
  );
}

function Participant({ value, fallback, icon: Icon }) {
  return (
    <div className="flex min-w-0 items-center gap-2">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
        <Icon size={16} aria-hidden="true" />
      </span>
      <span className="min-w-0">
        <span className="block truncate font-medium text-foreground">
          {value?.name || fallback}
        </span>
        <span className="block truncate text-xs text-muted-foreground">
          {value?.email || "Contact unavailable"}
        </span>
      </span>
    </div>
  );
}

function BookingTableRows({ bookings, loading, onViewDetails }) {
  if (loading) {
    return Array.from({ length: 5 }, (_, index) => (
      <tr key={index} aria-hidden="true">
        <td colSpan={8} className="px-5 py-4">
          <div className="h-8 animate-pulse rounded bg-muted" />
        </td>
      </tr>
    ));
  }

  if (bookings.length === 0) {
    return (
      <tr>
        <td colSpan={8} className="px-5 py-12 text-center text-sm text-muted-foreground">
          No bookings found.
        </td>
      </tr>
    );
  }

  return bookings.map((booking) => (
    <tr key={booking.id} className="border-t border-border/70">
      <td className="px-5 py-4">
        <span className="block max-w-36 truncate font-mono text-xs text-muted-foreground">
          {booking.id}
        </span>
        <span className="mt-1 flex flex-wrap items-center gap-1 text-xs text-muted-foreground">
          {formatDate(booking.createdAt)}
          {isNewBooking(booking.createdAt) && <NewBookingTag />}
        </span>
      </td>
      <td className="px-5 py-4">
        <Participant value={booking.customer} fallback="Unknown customer" icon={UserRound} />
      </td>
      <td className="whitespace-nowrap px-5 py-4 text-sm text-foreground">
        {booking.package?.name || "Package unavailable"}
      </td>
      <td className="whitespace-nowrap px-5 py-4 text-sm text-muted-foreground">
        {booking.manager?.name || "Unknown manager"}
      </td>
      <td className="whitespace-nowrap px-5 py-4 text-sm text-muted-foreground">
        {formatDate(booking.eventDate)}
      </td>
      <td className="whitespace-nowrap px-5 py-4 text-right text-sm font-semibold text-foreground">
        {formatCurrency(booking.totalPrice)}
      </td>
      <td className="px-5 py-4">
        <div className="flex min-w-28 flex-col items-start gap-1.5">
          <StatusBadge value={booking.bookingStatus} />
          <StatusBadge value={booking.paymentStatus} payment />
        </div>
      </td>
      <td className="px-5 py-4 text-right">
        <Button type="button" variant="ghost" size="sm" onClick={() => onViewDetails(booking)}>
          Details
        </Button>
      </td>
    </tr>
  ));
}

function BookingCards({ bookings, loading, onViewDetails }) {
  if (loading) {
    return (
      <div className="space-y-3 p-4 2xl:hidden">
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index} className="h-48 animate-pulse rounded-xl border border-border/70 bg-muted/50" />
        ))}
      </div>
    );
  }

  if (bookings.length === 0) {
    return (
      <p className="border-t border-border/70 px-5 py-10 text-center text-sm text-muted-foreground 2xl:hidden">
        No bookings found.
      </p>
    );
  }

  return (
    <div className="space-y-3 border-t border-border/70 p-4 2xl:hidden">
      {bookings.map((booking) => (
        <details
          key={booking.id}
          className="group rounded-xl border border-border/70 bg-background/70"
        >
          <summary className="flex cursor-pointer list-none items-start justify-between gap-3 p-4 [&::-webkit-details-marker]:hidden">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <Participant value={booking.customer} fallback="Unknown customer" icon={UserRound} />
                {isNewBooking(booking.createdAt) && <NewBookingTag />}
              </div>
              <span className="mt-1 block truncate text-sm font-semibold text-foreground">
                {booking.package?.name || "Package unavailable"}
              </span>
            </div>
            <span className="flex shrink-0 items-center gap-2">
              <span className="text-sm font-semibold text-foreground">
                {formatCurrency(booking.totalPrice)}
              </span>
              <ChevronDown
                size={16}
                aria-hidden="true"
                className="text-muted-foreground transition-transform group-open:rotate-180"
              />
            </span>
          </summary>
          <div className="space-y-3 border-t border-border/70 p-4 pt-3">
            <p className="break-all font-mono text-xs text-muted-foreground">
              Booking ID: {booking.id}
            </p>
            <p className="text-xs text-muted-foreground">
              Manager: {booking.manager?.name || "Unknown manager"}
            </p>
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <CalendarDays size={14} aria-hidden="true" />
              Event: {formatDate(booking.eventDate)}
            </p>
            <div className="flex flex-wrap gap-2">
              <StatusBadge value={booking.bookingStatus} />
              <StatusBadge value={booking.paymentStatus} payment />
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="w-full"
              onClick={() => onViewDetails(booking)}
            >
              View details
            </Button>
          </div>
        </details>
      ))}
    </div>
  );
}

function DetailField({ label, children }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-1 break-words text-sm font-medium text-foreground">{children}</dd>
    </div>
  );
}

function BookingDetails({
  bookingId,
  state,
  loading,
  onClose,
  onRetry,
  modal = true,
}) {
  useEffect(() => {
    if (!bookingId || !modal) return undefined;
    function closeOnEscape(event) {
      if (event.key === "Escape") onClose?.();
    }
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [bookingId, onClose, modal]);

  if (!bookingId) return null;
  const booking = state.result;

  const content = (
    <section
      role={modal ? "dialog" : undefined}
      aria-modal={modal ? "true" : undefined}
      aria-labelledby="admin-booking-details-heading"
      className={
        modal
          ? "relative max-h-[92vh] w-full overflow-y-auto rounded-t-3xl border border-border/80 bg-card p-5 shadow-2xl sm:max-w-3xl sm:rounded-3xl sm:p-6"
          : "w-full rounded-2xl border border-border/80 bg-card p-5 shadow-sm sm:p-6"
      }
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-primary">Booking details</p>
          <h2 id="admin-booking-details-heading" className="mt-1 truncate font-mono text-sm text-foreground">
            {bookingId}
          </h2>
          {booking && !state.error && (
            <div className="mt-4 max-w-md">
              <Participant value={booking.customer} fallback="Unknown customer" icon={UserRound} />
            </div>
          )}
        </div>
        {modal && (
          <Button type="button" variant="ghost" size="icon" aria-label="Close" onClick={onClose}>
            <X size={17} aria-hidden="true" />
          </Button>
        )}
      </div>

      {loading ? (
        <div role="status" aria-label="Loading booking details" className="mt-5 space-y-3">
          <div className="h-24 animate-pulse rounded-xl bg-muted" />
          <div className="h-36 animate-pulse rounded-xl bg-muted" />
        </div>
      ) : state.error ? (
        <div role="alert" className="mt-5 rounded-xl bg-destructive/5 p-4 text-sm text-destructive">
          <p>Booking details could not be loaded: {state.error}</p>
          <Button type="button" variant="outline" className="mt-3" onClick={onRetry}>
            Retry
          </Button>
        </div>
      ) : booking ? (
        <>
          <div className="mt-5 flex flex-wrap gap-2">
            <StatusBadge value={booking.bookingStatus} />
            <StatusBadge value={booking.paymentStatus} payment />
          </div>
          <dl className="mt-5 grid gap-4 rounded-xl border border-border/70 bg-background/70 p-4 sm:grid-cols-3">
            <DetailField label="Event date">{formatDate(booking.eventDate, true)}</DetailField>
            <DetailField label="Created">{formatDate(booking.createdAt, true)}</DetailField>
            <DetailField label="Total amount">{formatCurrency(booking.totalPrice)}</DetailField>
            <DetailField label="Guest count">{booking.guestCount}</DetailField>
            <DetailField label="Price per person">
              {booking.package?.pricePerPerson == null
                ? "Unavailable"
                : formatCurrency(booking.package.pricePerPerson)}
            </DetailField>
            <DetailField label="Event location">{booking.eventLocation || "Not provided"}</DetailField>
          </dl>

          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <section className="rounded-xl border border-border/70 p-4">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <UserRound size={16} className="text-primary" aria-hidden="true" />
                Catering manager
              </h3>
              <p className="mt-3 text-sm font-medium text-foreground">
                {booking.manager?.name || "Manager unavailable"}
              </p>
              <p className="mt-1 break-all text-xs text-muted-foreground">
                {booking.manager?.email || "Contact unavailable"}
              </p>
            </section>
            <section className="rounded-xl border border-border/70 p-4">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <Utensils size={16} className="text-primary" aria-hidden="true" />
                Catering package
              </h3>
              <p className="mt-3 text-sm font-medium text-foreground">
                {booking.package?.name || "Package unavailable"}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {booking.package?.pricePerPerson == null
                  ? "Package price unavailable"
                  : `${formatCurrency(booking.package.pricePerPerson)} per person`}
              </p>
            </section>
          </div>

          <section className="mt-5 rounded-xl border border-border/70 p-4">
            <h3 className="text-sm font-semibold text-foreground">Special requests</h3>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-muted-foreground">
              {booking.specialRequests || "No special requests."}
            </p>
          </section>
        </>
      ) : null}
    </section>
  );

  if (!modal) return content;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-5">
      <button
        type="button"
        aria-label="Close booking details"
        className="absolute inset-0 bg-slate-950/45 backdrop-blur-[2px]"
        onClick={onClose}
      />
      {content}
    </div>
  );
}

export default function AdminBookings() {
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [bookingStatus, setBookingStatus] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [requestState, setRequestState] = useState({ key: null, result: null, error: "" });
  const [selectedBookingId, setSelectedBookingId] = useState(null);
  const [detailsReloadKey, setDetailsReloadKey] = useState(0);
  const [detailsState, setDetailsState] = useState({ key: null, result: null, error: "" });

  const requestKey = `${page}:${search}:${bookingStatus}:${paymentStatus}:${reloadKey}`;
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
    if (bookingStatus) query.set("bookingStatus", bookingStatus);
    if (paymentStatus) query.set("paymentStatus", paymentStatus);

    apiRequest(`/bookings/admin?${query.toString()}`, {
      authenticated: true,
      signal: controller.signal,
    })
      .then((result) => {
        if (!isBookingList(result)) {
          throw new Error("The CaterPro API returned invalid booking data.");
        }
        setRequestState({ key: requestKey, result, error: "" });
      })
      .catch((requestError) => {
        if (!controller.signal.aborted) {
          setRequestState({
            key: requestKey,
            result: null,
            error: requestError.message || "Unable to load bookings.",
          });
        }
      });

    return () => controller.abort();
  }, [page, search, bookingStatus, paymentStatus, reloadKey, requestKey]);

  useEffect(() => {
    if (!selectedBookingId) return undefined;
    const controller = new AbortController();
    apiRequest(`/bookings/admin/${encodeURIComponent(selectedBookingId)}`, {
      authenticated: true,
      signal: controller.signal,
    })
      .then((result) => {
        if (!isBooking(result)) {
          throw new Error("The CaterPro API returned invalid booking details.");
        }
        setDetailsState({ key: detailsKey, result, error: "" });
      })
      .catch((requestError) => {
        if (!controller.signal.aborted) {
          setDetailsState({
            key: detailsKey,
            result: null,
            error: requestError.message || "Unable to load booking details.",
          });
        }
      });

    return () => controller.abort();
  }, [selectedBookingId, detailsReloadKey, detailsKey]);

  const isCurrentRequest = requestState.key === requestKey;
  const loading = !isCurrentRequest;
  const result = isCurrentRequest ? requestState.result : null;
  const error = isCurrentRequest ? requestState.error : "";
  const bookings = result?.items || [];
  const pagination = result?.pagination;
  const isCurrentDetails = detailsState.key === detailsKey;
  const detailsLoading = Boolean(selectedBookingId) && !isCurrentDetails;
  const bookingDetails = isCurrentDetails
    ? detailsState
    : { key: detailsKey, result: null, error: "" };

  function applyFilters(event) {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
    setSelectedBookingId(null);
  }

  function changeFilter(setter, value) {
    setter(value);
    setPage(1);
    setSelectedBookingId(null);
  }

  function viewDetails(booking) {
    setDetailsState({ key: null, result: null, error: "" });
    setDetailsReloadKey(0);
    setSelectedBookingId(booking.id);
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
            <li aria-current="page" className="font-medium text-foreground">Bookings</li>
          </ol>
        </nav>
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-primary">
          Administrator
        </p>
        <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          All Bookings
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-base">
          Review event requests, customer and manager details, and payment status across CaterPro.
        </p>
      </header>

      <section className="overflow-hidden rounded-3xl border border-border/80 bg-card shadow-sm">
        <div className="flex flex-col gap-4 border-b border-border/70 p-5 sm:px-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 className="font-semibold text-foreground">Booking records</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {pagination ? `${pagination.totalCount} bookings` : "Search and filter platform bookings"}
            </p>
          </div>
          <form
            onSubmit={applyFilters}
            className="grid gap-3 sm:grid-cols-[minmax(14rem,1fr)_11rem_11rem_auto]"
          >
            <label className="relative block">
              <span className="sr-only">Search bookings by ID, customer, manager, or package</span>
              <Search
                size={16}
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
              />
              <input
                type="search"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Search bookings"
                className="min-h-10 w-full rounded-xl border border-border bg-background pl-9 pr-3 text-sm text-foreground outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring/50"
              />
            </label>
            <label>
              <span className="sr-only">Filter by booking status</span>
              <select
                value={bookingStatus}
                onChange={(event) => changeFilter(setBookingStatus, event.target.value)}
                className="min-h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground"
              >
                <option value="">All booking statuses</option>
                {bookingStatuses.map((status) => (
                  <option key={status} value={status}>{formatStatus(status)}</option>
                ))}
              </select>
            </label>
            <label>
              <span className="sr-only">Filter by payment status</span>
              <select
                value={paymentStatus}
                onChange={(event) => changeFilter(setPaymentStatus, event.target.value)}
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

        {error ? (
          <div
            role="alert"
            className="flex flex-col gap-3 px-5 py-8 text-sm text-destructive sm:flex-row sm:items-center sm:justify-between sm:px-6"
          >
            <p>Bookings could not be loaded: {error}</p>
            <Button type="button" variant="outline" onClick={() => setReloadKey((key) => key + 1)}>
              Retry
            </Button>
          </div>
        ) : (
          <>
            <div className="hidden overflow-x-auto 2xl:block">
              <table className="w-full min-w-[1120px] text-left text-sm">
                <thead className="bg-muted/50 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <th scope="col" className="px-5 py-3">Booking / created</th>
                    <th scope="col" className="px-5 py-3">Customer</th>
                    <th scope="col" className="px-5 py-3">Package</th>
                    <th scope="col" className="px-5 py-3">Manager</th>
                    <th scope="col" className="px-5 py-3">Event date</th>
                    <th scope="col" className="px-5 py-3 text-right">Total</th>
                    <th scope="col" className="px-5 py-3">Statuses</th>
                    <th scope="col" className="px-5 py-3 text-right">Details</th>
                  </tr>
                </thead>
                <tbody aria-busy={loading}>
                  <BookingTableRows bookings={bookings} loading={loading} onViewDetails={viewDetails} />
                </tbody>
              </table>
            </div>
            <BookingCards bookings={bookings} loading={loading} onViewDetails={viewDetails} />
          </>
        )}

        {!error && pagination && pagination.totalPages > 0 && (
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

      <BookingDetails
        bookingId={selectedBookingId}
        state={bookingDetails}
        loading={detailsLoading}
        onClose={() => setSelectedBookingId(null)}
        onRetry={() => setDetailsReloadKey((key) => key + 1)}
      />
    </div>
  );
}

export function AdminBookingDetailsPage({ bookingId }) {
  const [reloadKey, setReloadKey] = useState(0);
  const [requestState, setRequestState] = useState({
    key: null,
    result: null,
    error: "",
  });
  const requestKey = `${bookingId}:${reloadKey}`;

  useEffect(() => {
    const controller = new AbortController();
    apiRequest(`/bookings/admin/${encodeURIComponent(bookingId)}`, {
      authenticated: true,
      signal: controller.signal,
    })
      .then((result) => {
        if (!isBooking(result)) {
          throw new Error("The CaterPro API returned invalid booking details.");
        }
        setRequestState({ key: requestKey, result, error: "" });
      })
      .catch((requestError) => {
        if (!controller.signal.aborted) {
          setRequestState({
            key: requestKey,
            result: null,
            error: requestError.message || "Unable to load booking details.",
          });
        }
      });

    return () => controller.abort();
  }, [bookingId, reloadKey, requestKey]);

  const isCurrentRequest = requestState.key === requestKey;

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
            <li>
              <Link href="/dashboard/admin/bookings" className="transition-colors hover:text-primary">
                Bookings
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="font-medium text-foreground">Details</li>
          </ol>
        </nav>
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-primary">
          Administrator
        </p>
        <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          Booking details
        </h1>
      </header>
      <BookingDetails
        bookingId={bookingId}
        state={isCurrentRequest ? requestState : { result: null, error: "" }}
        loading={!isCurrentRequest}
        onRetry={() => setReloadKey((key) => key + 1)}
        modal={false}
      />
    </div>
  );
}
