"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Eye,
  RefreshCw,
  Search,
  Utensils,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { apiRequest } from "@/lib/api-client";

const PAGE_SIZE = 20;
const bookingStatuses = ["pending", "confirmed", "rejected", "completed", "cancelled"];
const paymentStatuses = ["not_due", "due", "paid"];
const currencyFormatter = new Intl.NumberFormat("en-BD", {
  style: "currency",
  currency: "BDT",
  maximumFractionDigits: 2,
});

function formatCurrency(value) {
  return Number.isFinite(value) ? currencyFormatter.format(value) : "—";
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
      : { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" },
  ).format(date);
}

function formatStatus(value) {
  return value
    .split(/[_-]/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function StatusBadge({ value, payment = false }) {
  const tone = payment
    ? value === "paid"
      ? "bg-emerald-500/10 text-emerald-800 dark:text-emerald-300"
      : value === "due"
        ? "bg-destructive/10 text-destructive"
        : "bg-muted text-muted-foreground"
    : value === "confirmed" || value === "completed"
      ? "bg-emerald-500/10 text-emerald-800 dark:text-emerald-300"
      : value === "rejected" || value === "cancelled"
        ? "bg-destructive/10 text-destructive"
        : "bg-amber-500/15 text-amber-900 dark:text-amber-200";

  return (
    <span className={`inline-flex min-h-7 items-center rounded-full px-2.5 text-xs font-semibold ${tone}`}>
      {formatStatus(value)}
    </span>
  );
}

function ErrorNotice({ message, onRetry }) {
  return (
    <div
      role="alert"
      className="flex flex-col gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 p-4 sm:flex-row sm:items-center sm:justify-between"
    >
      <p className="text-sm leading-6 text-foreground">{message}</p>
      <Button type="button" variant="outline" size="sm" onClick={onRetry} className="gap-2">
        <RefreshCw size={14} aria-hidden="true" />
        Retry
      </Button>
    </div>
  );
}

function BookingSkeleton() {
  return (
    <div aria-label="Loading booking requests" aria-busy="true">
      <div className="hidden space-y-3 p-5 md:block">
        {[0, 1, 2, 3].map((item) => (
          <div key={item} className="h-14 animate-pulse rounded-xl bg-muted/70" />
        ))}
      </div>
      <div className="space-y-3 p-4 md:hidden">
        {[0, 1, 2].map((item) => (
          <div key={item} className="h-44 animate-pulse rounded-xl bg-muted/70" />
        ))}
      </div>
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

function BookingDialog({ title, children, onClose, wide = false, layer = 60 }) {
  const titleId = `manager-dialog-${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;

  useEffect(() => {
    function closeOnEscape(event) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [onClose]);

  return (
    <div className={`fixed inset-0 ${layer === 70 ? "z-[70]" : "z-[60]"} flex items-end justify-center bg-foreground/35 p-0 backdrop-blur-[2px] sm:items-center sm:p-5`}>
      <button
        type="button"
        aria-label="Close dialog"
        className="absolute inset-0"
        onClick={onClose}
      />
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`relative max-h-[94vh] w-full overflow-y-auto rounded-t-3xl border border-border bg-card p-5 shadow-2xl sm:rounded-3xl sm:p-7 ${
          wide ? "max-w-3xl" : "max-w-lg"
        }`}
      >
        <div className="mb-5 flex items-start justify-between gap-4">
          <h2
            id={titleId}
            className="text-xl font-semibold tracking-tight text-foreground"
          >
            {title}
          </h2>
          <Button type="button" variant="ghost" size="icon" aria-label="Close dialog" onClick={onClose}>
            <X size={18} aria-hidden="true" />
          </Button>
        </div>
        {children}
      </section>
    </div>
  );
}

function BookingActions({ booking, onView, onChooseAction, disabled = false }) {
  return (
    <div className="flex flex-wrap items-center gap-1">
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={() => onView(booking.id)}
        className="gap-1.5"
      >
        <Eye size={14} aria-hidden="true" />
        Details
      </Button>
      {booking.bookingStatus === "pending" && (
        <>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={`Accept booking from ${booking.customer?.name || "customer"}`}
            title="Accept request"
            disabled={disabled}
            onClick={() => onChooseAction("confirm", booking)}
            className="text-emerald-700 hover:bg-emerald-500/10 hover:text-emerald-800 dark:text-emerald-300"
          >
            <Check size={16} aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={`Reject booking from ${booking.customer?.name || "customer"}`}
            title="Reject request"
            disabled={disabled}
            onClick={() => onChooseAction("reject", booking)}
            className="text-destructive hover:bg-destructive/10"
          >
            <X size={16} aria-hidden="true" />
          </Button>
        </>
      )}
    </div>
  );
}

function BookingList({ items, status, onView, onChooseAction, actionPending }) {
  if (status === "loading") return <BookingSkeleton />;

  if (items.length === 0) {
    return (
      <div className="px-5 py-14 text-center">
        <CalendarDays size={28} className="mx-auto text-muted-foreground" aria-hidden="true" />
        <h2 className="mt-3 text-base font-semibold text-foreground">No booking requests found</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          New requests for your packages will appear here.
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full min-w-[980px] text-left">
          <thead className="bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              <th className="px-5 py-3 font-semibold">Customer / package</th>
              <th className="px-5 py-3 font-semibold">Event</th>
              <th className="px-5 py-3 text-right font-semibold">Guests</th>
              <th className="px-5 py-3 text-right font-semibold">Total amount</th>
              <th className="px-5 py-3 font-semibold">Status</th>
              <th className="px-5 py-3 text-right font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody>
            {items.map((booking) => (
              <tr key={booking.id} className="border-t border-border/70">
                <td className="px-5 py-4">
                  <p className="font-medium text-foreground">
                    {booking.customer?.name || "Unknown customer"}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {booking.package?.name || "Package unavailable"}
                  </p>
                </td>
                <td className="px-5 py-4">
                  <p className="text-sm font-medium text-foreground">
                    {booking.eventType || "Not specified"}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {formatDate(booking.eventDate)}
                  </p>
                </td>
                <td className="whitespace-nowrap px-5 py-4 text-right text-sm text-foreground">
                  {booking.guestCount.toLocaleString("en-BD")}
                </td>
                <td className="whitespace-nowrap px-5 py-4 text-right text-sm font-semibold text-foreground">
                  {formatCurrency(booking.totalPrice)}
                </td>
                <td className="px-5 py-4">
                  <div className="flex flex-col items-start gap-1.5">
                    <StatusBadge value={booking.bookingStatus} />
                    <StatusBadge value={booking.paymentStatus} payment />
                  </div>
                </td>
                <td className="px-5 py-4 text-right">
                  <div className="flex justify-end">
                    <BookingActions
                      booking={booking}
                      onView={onView}
                      onChooseAction={onChooseAction}
                      disabled={actionPending}
                    />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="space-y-3 border-t border-border/70 p-4 md:hidden">
        {items.map((booking) => (
          <article
            key={booking.id}
            className="rounded-xl border border-border/70 bg-background/70 p-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="truncate text-sm font-semibold text-foreground">
                  {booking.customer?.name || "Unknown customer"}
                </h2>
                <p className="mt-1 truncate text-xs text-muted-foreground">
                  {booking.package?.name || "Package unavailable"}
                </p>
              </div>
              <p className="shrink-0 text-sm font-semibold text-foreground">
                {formatCurrency(booking.totalPrice)}
              </p>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-3 text-xs">
              <p className="text-muted-foreground">
                Event: <span className="font-medium text-foreground">{booking.eventType || "Not specified"}</span>
              </p>
              <p className="text-muted-foreground">
                Guests: <span className="font-medium text-foreground">{booking.guestCount}</span>
              </p>
              <p className="col-span-2 flex items-center gap-1.5 text-muted-foreground">
                <CalendarDays size={14} aria-hidden="true" />
                {formatDate(booking.eventDate)}
              </p>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <StatusBadge value={booking.bookingStatus} />
              <StatusBadge value={booking.paymentStatus} payment />
            </div>
            <div className="mt-3 border-t border-border/70 pt-2">
              <BookingActions
                booking={booking}
                onView={onView}
                onChooseAction={onChooseAction}
                disabled={actionPending}
              />
            </div>
          </article>
        ))}
      </div>
    </>
  );
}

function BookingDetails({ state, onClose, onRetry, onChooseAction, actionPending }) {
  const booking = state.booking;

  return (
    <BookingDialog title="Booking request details" onClose={onClose} wide>
      {state.status === "loading" ? (
        <div role="status" aria-label="Loading booking details" className="space-y-3">
          <div className="h-24 animate-pulse rounded-xl bg-muted" />
          <div className="h-40 animate-pulse rounded-xl bg-muted" />
        </div>
      ) : state.status === "error" ? (
        <div role="alert" className="rounded-xl border border-destructive/25 bg-destructive/5 p-4">
          <p className="text-sm text-destructive">
            Booking details could not be loaded: {state.error}
          </p>
          <Button type="button" variant="outline" size="sm" onClick={onRetry} className="mt-3 gap-2">
            <RefreshCw size={14} aria-hidden="true" />
            Retry
          </Button>
        </div>
      ) : booking ? (
        <>
          <div className="flex flex-wrap gap-2">
            <StatusBadge value={booking.bookingStatus} />
            <StatusBadge value={booking.paymentStatus} payment />
          </div>
          <dl className="mt-4 grid gap-4 rounded-xl border border-border/70 bg-background/70 p-4 sm:grid-cols-3">
            <DetailField label="Customer">{booking.customer?.name || "Unknown customer"}</DetailField>
            <DetailField label="Package">{booking.package?.name || "Package unavailable"}</DetailField>
            <DetailField label="Event type">{booking.eventType || "Not specified"}</DetailField>
            <DetailField label="Event date">{formatDate(booking.eventDate, true)}</DetailField>
            <DetailField label="Event location">{booking.eventLocation || "Not provided"}</DetailField>
            <DetailField label="Guest count">{booking.guestCount.toLocaleString("en-BD")}</DetailField>
            <DetailField label="Price per person">{formatCurrency(booking.pricePerPerson)}</DetailField>
            <DetailField label="Total booking amount">{formatCurrency(booking.totalPrice)}</DetailField>
            <DetailField label="Payment status">{formatStatus(booking.paymentStatus)}</DetailField>
          </dl>

          <section className="mt-5 rounded-xl border border-border/70 p-4">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <Utensils size={16} className="text-primary" aria-hidden="true" />
              Included menu
            </h3>
            {booking.package?.menuItems?.length ? (
              <ul className="mt-3 grid gap-3 sm:grid-cols-2">
                {booking.package.menuItems.map((item, index) => (
                  <li
                    key={item._id || `${item.name}-${index}`}
                    className="rounded-lg border border-border/70 bg-background/60 p-3"
                  >
                    <p className="text-sm font-medium text-foreground">{item.name}</p>
                    {item.foodCategory && (
                      <p className="mt-1 text-xs font-medium text-primary">{item.foodCategory}</p>
                    )}
                    {item.description && (
                      <p className="mt-1 text-xs leading-5 text-muted-foreground">{item.description}</p>
                    )}
                    {item.image && (
                      <a
                        href={item.image}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-2 inline-block text-xs font-medium text-primary underline-offset-2 hover:underline"
                      >
                        View menu image
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-sm text-muted-foreground">No menu items are listed for this package.</p>
            )}
          </section>

          <section className="mt-4 rounded-xl border border-border/70 p-4">
            <h3 className="text-sm font-semibold text-foreground">Special requirements</h3>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-muted-foreground">
              {booking.specialRequirements || "No special requirements."}
            </p>
          </section>

          {booking.bookingStatus === "pending" && (
            <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="destructive"
                disabled={actionPending}
                onClick={() => onChooseAction("reject", booking)}
                className="gap-2"
              >
                <X size={15} aria-hidden="true" />
                Reject request
              </Button>
              <Button
                type="button"
                disabled={actionPending}
                onClick={() => onChooseAction("confirm", booking)}
                className="gap-2"
              >
                <Check size={15} aria-hidden="true" />
                Accept request
              </Button>
            </div>
          )}
        </>
      ) : null}
    </BookingDialog>
  );
}

function BookingConfirmation({ confirmation, pending, onCancel, onConfirm }) {
  if (!confirmation) return null;
  const accepting = confirmation.type === "confirm";
  const action = accepting ? "Accept" : "Reject";

  return (
    <BookingDialog
      title={`${action} booking request?`}
      onClose={onCancel}
      layer={70}
    >
      <p className="text-sm leading-6 text-muted-foreground">
        {accepting
          ? `Confirm the request from ${confirmation.booking.customer?.name || "this customer"}?`
          : `Reject the request from ${confirmation.booking.customer?.name || "this customer"}?`}
        {" "}This changes only the booking status.
      </p>
      <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button type="button" variant="outline" disabled={pending} onClick={onCancel}>
          Cancel
        </Button>
        <Button
          type="button"
          variant={accepting ? "default" : "destructive"}
          disabled={pending}
          onClick={onConfirm}
          className="gap-2"
        >
          {pending ? "Saving…" : `${action} request`}
        </Button>
      </div>
    </BookingDialog>
  );
}

export default function ManagerBookings({ initialBookingId = null }) {
  const router = useRouter();
  const [page, setPage] = useState(1);
  const [draft, setDraft] = useState({
    search: "",
    bookingStatus: "",
    eventDateFrom: "",
    eventDateTo: "",
  });
  const [filters, setFilters] = useState({
    search: "",
    bookingStatus: "",
    eventDateFrom: "",
    eventDateTo: "",
  });
  const [listState, setListState] = useState({
    status: "loading",
    items: [],
    pagination: null,
    error: "",
  });
  const [reloadKey, setReloadKey] = useState(0);
  const [selectedBookingId, setSelectedBookingId] = useState(initialBookingId);
  const [detailsRetry, setDetailsRetry] = useState(0);
  const [detailsState, setDetailsState] = useState({
    status: "loading",
    booking: null,
    error: "",
  });
  const [confirmation, setConfirmation] = useState(null);
  const [actionPending, setActionPending] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    async function loadBookings() {
      setListState((current) => ({ ...current, status: "loading", error: "" }));
      try {
        const query = new URLSearchParams({
          page: String(page),
          limit: String(PAGE_SIZE),
        });
        if (filters.search) query.set("search", filters.search);
        if (filters.bookingStatus) query.set("bookingStatus", filters.bookingStatus);
        if (filters.eventDateFrom) query.set("eventDateFrom", filters.eventDateFrom);
        if (filters.eventDateTo) query.set("eventDateTo", filters.eventDateTo);

        const result = await apiRequest(`/bookings/received?${query.toString()}`, {
          authenticated: true,
          signal: controller.signal,
        });
        if (!Array.isArray(result?.items) || !result?.pagination) {
          throw new Error("The API returned an unexpected booking list.");
        }
        setListState({
          status: "success",
          items: result.items,
          pagination: result.pagination,
          error: "",
        });
      } catch (error) {
        if (error?.name === "AbortError" || controller.signal.aborted) return;
        setListState({
          status: "error",
          items: [],
          pagination: null,
          error: error.message || "Unable to load booking requests.",
        });
      }
    }

    loadBookings();
    return () => controller.abort();
  }, [page, filters, reloadKey]);

  useEffect(() => {
    if (!selectedBookingId) return undefined;
    const controller = new AbortController();

    async function loadDetails() {
      try {
        const booking = await apiRequest(
          `/bookings/received/${encodeURIComponent(selectedBookingId)}`,
          { authenticated: true, signal: controller.signal },
        );
        setDetailsState({ status: "success", booking, error: "" });
      } catch (error) {
        if (error?.name === "AbortError" || controller.signal.aborted) return;
        setDetailsState({
          status: "error",
          booking: null,
          error: error.message || "Unable to load booking details.",
        });
      }
    }

    loadDetails();
    return () => controller.abort();
  }, [selectedBookingId, detailsRetry]);

  function reload() {
    setReloadKey((value) => value + 1);
  }

  function openBooking(id) {
    setDetailsState({ status: "loading", booking: null, error: "" });
    setSelectedBookingId(id);
  }

  function closeBookingDetails() {
    setSelectedBookingId(null);
    if (typeof window === "undefined") return;
    const url = new URL(window.location.href);
    if (!url.searchParams.has("bookingId")) return;
    url.searchParams.delete("bookingId");
    router.replace(`${url.pathname}${url.search}${url.hash}`, { scroll: false });
  }

  function retryDetails() {
    setDetailsState({ status: "loading", booking: null, error: "" });
    setDetailsRetry((count) => count + 1);
  }

  function applyFilters(event) {
    event.preventDefault();
    if (
      draft.eventDateFrom
      && draft.eventDateTo
      && draft.eventDateFrom > draft.eventDateTo
    ) {
      toast.error("The event date range is invalid.");
      return;
    }
    setPage(1);
    setFilters({
      search: draft.search.trim(),
      bookingStatus: draft.bookingStatus,
      eventDateFrom: draft.eventDateFrom,
      eventDateTo: draft.eventDateTo,
    });
  }

  function clearFilters() {
    const emptyFilters = {
      search: "",
      bookingStatus: "",
      eventDateFrom: "",
      eventDateTo: "",
    };
    setDraft(emptyFilters);
    setFilters(emptyFilters);
    setPage(1);
  }

  async function submitAction() {
    if (!confirmation || actionPending) return;
    setActionPending(true);
    try {
      await apiRequest(
        `/bookings/${encodeURIComponent(confirmation.booking.id)}/${confirmation.type}`,
        { method: "PATCH", authenticated: true },
      );
      toast.success(
        confirmation.type === "confirm"
          ? "Booking request accepted."
          : "Booking request rejected.",
      );
      setConfirmation(null);
      reload();
      if (selectedBookingId) retryDetails();
    } catch (error) {
      toast.error(error.message || "The booking request could not be updated.");
    } finally {
      setActionPending(false);
    }
  }

  const pagination = listState.pagination;
  const totalPages = Math.max(1, Number(pagination?.totalPages) || 1);
  const hasFilters = Object.values(filters).some(Boolean);

  return (
    <div className="space-y-7">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-primary">
            Catering Manager
          </p>
          <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            Booking Requests
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">
            Review customer requests, check event requirements, and respond to pending bookings.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          onClick={reload}
          disabled={listState.status === "loading"}
          aria-label="Refresh booking requests"
          className="gap-2 self-start sm:self-auto"
        >
          <RefreshCw size={15} aria-hidden="true" />
          Refresh
        </Button>
      </header>

      <form
        onSubmit={applyFilters}
        className="grid gap-3 rounded-2xl border border-border/80 bg-card p-4 sm:grid-cols-2 lg:grid-cols-[minmax(190px,1.2fr)_minmax(150px,0.8fr)_minmax(145px,0.75fr)_minmax(145px,0.75fr)_auto_auto] lg:items-end"
      >
        <label className="block space-y-1.5">
          <span className="text-sm font-medium text-foreground">Customer name</span>
          <span className="relative block">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <input
              type="search"
              value={draft.search}
              maxLength={100}
              onChange={(event) => setDraft((current) => ({ ...current, search: event.target.value }))}
              placeholder="Search customers"
              className="min-h-10 w-full rounded-xl border border-input bg-background pl-9 pr-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
            />
          </span>
        </label>
        <label className="block space-y-1.5">
          <span className="text-sm font-medium text-foreground">Booking status</span>
          <select
            value={draft.bookingStatus}
            onChange={(event) => setDraft((current) => ({ ...current, bookingStatus: event.target.value }))}
            className="min-h-10 w-full rounded-xl border border-input bg-background px-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
          >
            <option value="">All statuses</option>
            {bookingStatuses.map((status) => (
              <option key={status} value={status}>{formatStatus(status)}</option>
            ))}
          </select>
        </label>
        <label className="block space-y-1.5">
          <span className="text-sm font-medium text-foreground">Event date from</span>
          <input
            type="date"
            value={draft.eventDateFrom}
            onChange={(event) => setDraft((current) => ({ ...current, eventDateFrom: event.target.value }))}
            className="min-h-10 w-full rounded-xl border border-input bg-background px-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
          />
        </label>
        <label className="block space-y-1.5">
          <span className="text-sm font-medium text-foreground">Event date to</span>
          <input
            type="date"
            value={draft.eventDateTo}
            onChange={(event) => setDraft((current) => ({ ...current, eventDateTo: event.target.value }))}
            className="min-h-10 w-full rounded-xl border border-input bg-background px-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
          />
        </label>
        <Button type="submit" className="gap-2">
          <Search size={15} aria-hidden="true" />
          Search
        </Button>
        {hasFilters && (
          <Button type="button" variant="ghost" onClick={clearFilters}>
            Clear
          </Button>
        )}
      </form>

      {listState.status === "error" ? (
        <ErrorNotice message={`Booking requests could not be loaded: ${listState.error}`} onRetry={reload} />
      ) : (
        <section className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-sm">
          <div className="flex flex-col gap-1 border-b border-border/70 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-semibold text-foreground">Your booking requests</h2>
              <p className="mt-1 text-xs text-muted-foreground">
                {pagination ? `${pagination.totalCount.toLocaleString("en-BD")} total requests` : "Loading requests"}
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Clock3 size={14} aria-hidden="true" />
              Accept or reject pending requests only
            </div>
          </div>
          <BookingList
            items={listState.items}
            status={listState.status}
            onView={openBooking}
            onChooseAction={(type, booking) => setConfirmation({ type, booking })}
            actionPending={actionPending}
          />
          {listState.status === "success" && listState.items.length > 0 && (
            <div className="flex flex-col gap-3 border-t border-border/70 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-muted-foreground">
                Page {page} of {totalPages}
              </p>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                  className="gap-1"
                >
                  <ChevronLeft size={15} aria-hidden="true" />
                  Previous
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={page >= totalPages}
                  onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
                  className="gap-1"
                >
                  Next
                  <ChevronRight size={15} aria-hidden="true" />
                </Button>
              </div>
            </div>
          )}
        </section>
      )}

      {selectedBookingId && (
        <BookingDetails
          state={detailsState}
          onClose={closeBookingDetails}
          onRetry={retryDetails}
          onChooseAction={(type, booking) => setConfirmation({ type, booking })}
          actionPending={actionPending}
        />
      )}
      <BookingConfirmation
        confirmation={confirmation}
        pending={actionPending}
        onCancel={() => setConfirmation(null)}
        onConfirm={submitAction}
      />
    </div>
  );
}
