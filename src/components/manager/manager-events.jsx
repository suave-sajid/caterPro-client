"use client";

import { useEffect, useState } from "react";
import {
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Eye,
  MapPin,
  RefreshCw,
  Search,
  Utensils,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { apiRequest } from "@/lib/api-client";

const PAGE_SIZE = 20;
const eventStatuses = ["confirmed", "preparation", "in_progress", "completed"];
const nextEventStatus = {
  confirmed: "preparation",
  preparation: "in_progress",
  in_progress: "completed",
};
const timelineSteps = [
  { value: "confirmed", label: "Confirmed" },
  { value: "preparation", label: "Preparation" },
  { value: "in_progress", label: "In progress" },
  { value: "completed", label: "Completed" },
];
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

function EventStatusBadge({ status }) {
  const tone = {
    confirmed: "bg-primary/10 text-primary",
    preparation: "bg-sky-500/10 text-sky-800 dark:text-sky-300",
    in_progress: "bg-indigo-500/10 text-indigo-800 dark:text-indigo-300",
    completed: "bg-emerald-500/10 text-emerald-800 dark:text-emerald-300",
  }[status] || "bg-muted text-muted-foreground";

  return (
    <span className={`inline-flex min-h-7 items-center rounded-full px-2.5 text-xs font-semibold ${tone}`}>
      {formatStatus(status)}
    </span>
  );
}

function PaymentStatusBadge({ status }) {
  const tone = status === "paid"
    ? "bg-emerald-500/10 text-emerald-800 dark:text-emerald-300"
    : status === "due"
      ? "bg-amber-500/15 text-amber-900 dark:text-amber-200"
      : "bg-muted text-muted-foreground";

  return (
    <span className={`inline-flex min-h-7 items-center rounded-full px-2.5 text-xs font-semibold ${tone}`}>
      Payment {formatStatus(status)}
    </span>
  );
}

function EventError({ message, onRetry }) {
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

function EventSkeleton() {
  return (
    <div aria-label="Loading events" aria-busy="true">
      <div className="hidden space-y-3 p-5 md:block">
        {[0, 1, 2, 3].map((item) => (
          <div key={item} className="h-14 animate-pulse rounded-xl bg-muted/70" />
        ))}
      </div>
      <div className="space-y-3 p-4 md:hidden">
        {[0, 1, 2].map((item) => (
          <div key={item} className="h-48 animate-pulse rounded-xl bg-muted/70" />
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

function ProgressTimeline({ status }) {
  const currentIndex = timelineSteps.findIndex((step) => step.value === status);

  return (
    <ol
      aria-label="Event progress"
      className="grid gap-2 sm:grid-cols-4"
    >
      {timelineSteps.map((step, index) => {
        const complete = currentIndex >= index;
        const current = currentIndex === index;
        return (
          <li
            key={step.value}
            aria-current={current ? "step" : undefined}
            className={`rounded-xl border p-3 ${
              current
                ? "border-primary/40 bg-primary/5"
                : complete
                  ? "border-emerald-500/20 bg-emerald-500/5"
                  : "border-border/70 bg-background/60"
            }`}
          >
            <span className="flex items-center gap-2">
              <span
                className={`flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                  complete
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground"
                }`}
              >
                {complete ? <Check size={13} aria-hidden="true" /> : index + 1}
              </span>
              <span className="text-xs font-semibold text-foreground">{step.label}</span>
            </span>
            <span className="mt-2 block pl-8 text-[11px] text-muted-foreground">
              {current ? "Current status" : complete ? "Complete" : "Upcoming"}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function EventDialog({ title, children, onClose, wide = false, layer = 60 }) {
  const titleId = `manager-event-dialog-${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;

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
          <h2 id={titleId} className="text-xl font-semibold tracking-tight text-foreground">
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

function EventActions({ event, onView, onProgress, disabled }) {
  const nextStatus = nextEventStatus[event.eventStatus];

  return (
    <div className="flex flex-wrap items-center gap-1">
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={() => onView(event.id)}
        className="gap-1.5"
      >
        <Eye size={14} aria-hidden="true" />
        Details
      </Button>
      {nextStatus && (
        <Button
          type="button"
          variant={nextStatus === "completed" ? "default" : "outline"}
          size="sm"
          disabled={disabled}
          onClick={() => onProgress(event, nextStatus)}
          className="gap-1.5"
        >
          <Check size={14} aria-hidden="true" />
          Update progress
        </Button>
      )}
    </div>
  );
}

function EventList({ items, status, onView, onProgress, actionPending }) {
  if (status === "loading") return <EventSkeleton />;

  if (items.length === 0) {
    return (
      <div className="px-5 py-14 text-center">
        <CalendarDays size={28} className="mx-auto text-muted-foreground" aria-hidden="true" />
        <h2 className="mt-3 text-base font-semibold text-foreground">No events found</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Events matching your filters will appear here when available.
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="hidden overflow-x-auto 2xl:block">
        <table className="w-full min-w-[1100px] text-left">
          <thead className="bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              <th className="px-5 py-3 font-semibold">Customer / package</th>
              <th className="px-5 py-3 font-semibold">Event</th>
              <th className="px-5 py-3 font-semibold">Location</th>
              <th className="px-5 py-3 text-right font-semibold">Guests</th>
              <th className="px-5 py-3 font-semibold">Progress / payment</th>
              <th className="px-5 py-3 text-right font-semibold">Total amount</th>
              <th className="px-5 py-3 text-right font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody>
            {items.map((event) => (
              <tr key={event.id} className="border-t border-border/70">
                <td className="px-5 py-4">
                  <p className="font-medium text-foreground">
                    {event.customer?.name || "Unknown customer"}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {event.package?.name || "Package unavailable"}
                  </p>
                </td>
                <td className="px-5 py-4">
                  <p className="text-sm font-medium text-foreground">
                    {formatDate(event.eventDate)}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {event.eventType || "Not specified"}
                  </p>
                </td>
                <td className="max-w-52 px-5 py-4 text-sm text-muted-foreground">
                  <span className="block truncate">{event.eventLocation || "Not provided"}</span>
                </td>
                <td className="whitespace-nowrap px-5 py-4 text-right text-sm text-foreground">
                  {event.guestCount.toLocaleString("en-BD")}
                </td>
                <td className="px-5 py-4">
                  <div className="flex flex-col items-start gap-1.5">
                    <EventStatusBadge status={event.eventStatus} />
                    <PaymentStatusBadge status={event.paymentStatus} />
                  </div>
                </td>
                <td className="whitespace-nowrap px-5 py-4 text-right text-sm font-semibold text-foreground">
                  {formatCurrency(event.totalPrice)}
                </td>
                <td className="px-5 py-4 text-right">
                  <div className="flex justify-end">
                    <EventActions
                      event={event}
                      onView={onView}
                      onProgress={onProgress}
                      disabled={actionPending}
                    />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="space-y-3 border-t border-border/70 p-4 2xl:hidden">
        {items.map((event) => (
          <article key={event.id} className="rounded-xl border border-border/70 bg-background/70 p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="truncate text-sm font-semibold text-foreground">
                  {event.package?.name || "Package unavailable"}
                </h2>
                <p className="mt-1 truncate text-xs text-muted-foreground">
                  {event.customer?.name || "Unknown customer"}
                </p>
              </div>
              <p className="shrink-0 text-sm font-semibold text-foreground">
                {formatCurrency(event.totalPrice)}
              </p>
            </div>
            <div className="mt-3 space-y-2 text-xs text-muted-foreground">
              <p className="flex items-center gap-1.5">
                <CalendarDays size={14} aria-hidden="true" />
                {formatDate(event.eventDate)} · {event.eventType || "Event type not specified"}
              </p>
              <p className="flex items-start gap-1.5">
                <MapPin size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
                <span className="line-clamp-2">{event.eventLocation || "Location not provided"}</span>
              </p>
              <p className="flex items-center gap-1.5">
                <Users size={14} aria-hidden="true" />
                {event.guestCount.toLocaleString("en-BD")} guests
              </p>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <EventStatusBadge status={event.eventStatus} />
              <PaymentStatusBadge status={event.paymentStatus} />
            </div>
            <div className="mt-3 border-t border-border/70 pt-2">
              <EventActions
                event={event}
                onView={onView}
                onProgress={onProgress}
                disabled={actionPending}
              />
            </div>
          </article>
        ))}
      </div>
    </>
  );
}

function EventDetails({ state, onClose, onRetry, onProgress, actionPending }) {
  const event = state.event;

  return (
    <EventDialog title="Event details" onClose={onClose} wide>
      {state.status === "loading" ? (
        <div role="status" aria-label="Loading event details" className="space-y-3">
          <div className="h-24 animate-pulse rounded-xl bg-muted" />
          <div className="h-40 animate-pulse rounded-xl bg-muted" />
        </div>
      ) : state.status === "error" ? (
        <div role="alert" className="rounded-xl border border-destructive/25 bg-destructive/5 p-4">
          <p className="text-sm text-destructive">Event details could not be loaded: {state.error}</p>
          <Button type="button" variant="outline" size="sm" onClick={onRetry} className="mt-3 gap-2">
            <RefreshCw size={14} aria-hidden="true" />
            Retry
          </Button>
        </div>
      ) : event ? (
        <>
          <div className="flex flex-wrap gap-2">
            <EventStatusBadge status={event.eventStatus} />
            <PaymentStatusBadge status={event.paymentStatus} />
          </div>
          <dl className="mt-4 grid gap-4 rounded-xl border border-border/70 bg-background/70 p-4 sm:grid-cols-3">
            <DetailField label="Customer">{event.customer?.name || "Unknown customer"}</DetailField>
            <DetailField label="Package">{event.package?.name || "Package unavailable"}</DetailField>
            <DetailField label="Event type">{event.eventType || "Not specified"}</DetailField>
            <DetailField label="Event date">{formatDate(event.eventDate, true)}</DetailField>
            <DetailField label="Event location">{event.eventLocation || "Not provided"}</DetailField>
            <DetailField label="Guest count">{event.guestCount.toLocaleString("en-BD")}</DetailField>
            <DetailField label="Total booking amount">{formatCurrency(event.totalPrice)}</DetailField>
            <DetailField label="Payment status">{formatStatus(event.paymentStatus)}</DetailField>
          </dl>

          <section className="mt-5 rounded-xl border border-border/70 p-4">
            <h3 className="mb-3 text-sm font-semibold text-foreground">Progress timeline</h3>
            <ProgressTimeline status={event.eventStatus} />
          </section>

          <section className="mt-4 rounded-xl border border-border/70 p-4">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <Utensils size={16} className="text-primary" aria-hidden="true" />
              Package menu
            </h3>
            {event.package?.menuItems?.length ? (
              <ul className="mt-3 grid gap-3 sm:grid-cols-2">
                {event.package.menuItems.map((item, index) => (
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
              {event.specialRequirements || "No special requirements."}
            </p>
          </section>

          {nextEventStatus[event.eventStatus] && (
            <div className="mt-5 flex justify-end">
              <Button
                type="button"
                disabled={actionPending}
                onClick={() => onProgress(event, nextEventStatus[event.eventStatus])}
                className="gap-2"
              >
                <Check size={15} aria-hidden="true" />
                {nextEventStatus[event.eventStatus] === "completed" ? "Complete event" : "Update progress"}
              </Button>
            </div>
          )}
        </>
      ) : null}
    </EventDialog>
  );
}

function CompletionConfirmation({ event, pending, onCancel, onConfirm }) {
  if (!event) return null;

  return (
    <EventDialog title="Complete this event?" onClose={onCancel} layer={70}>
      <p className="text-sm leading-6 text-muted-foreground">
        Mark the event for {event.customer?.name || "this customer"} as completed? This makes
        payment eligible for the customer and changes the payment status to Due. Payment is
        verified separately; this action cannot mark it as Paid.
      </p>
      <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button type="button" variant="outline" disabled={pending} onClick={onCancel}>
          Cancel
        </Button>
        <Button type="button" disabled={pending} onClick={onConfirm} className="gap-2">
          <Check size={15} aria-hidden="true" />
          {pending ? "Completing…" : "Complete event"}
        </Button>
      </div>
    </EventDialog>
  );
}

export default function ManagerEvents() {
  const [page, setPage] = useState(1);
  const [draft, setDraft] = useState({
    search: "",
    eventStatus: "",
    eventDateFrom: "",
    eventDateTo: "",
  });
  const [filters, setFilters] = useState({
    search: "",
    eventStatus: "",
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
  const [selectedEventId, setSelectedEventId] = useState(null);
  const [detailsRetry, setDetailsRetry] = useState(0);
  const [detailsState, setDetailsState] = useState({
    status: "loading",
    event: null,
    error: "",
  });
  const [completionEvent, setCompletionEvent] = useState(null);
  const [actionPending, setActionPending] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    async function loadEvents() {
      setListState((current) => ({ ...current, status: "loading", error: "" }));
      try {
        const query = new URLSearchParams({
          page: String(page),
          limit: String(PAGE_SIZE),
        });
        if (filters.search) query.set("search", filters.search);
        if (filters.eventStatus) query.set("eventStatus", filters.eventStatus);
        if (filters.eventDateFrom) query.set("eventDateFrom", filters.eventDateFrom);
        if (filters.eventDateTo) query.set("eventDateTo", filters.eventDateTo);

        const result = await apiRequest(`/bookings/events?${query.toString()}`, {
          authenticated: true,
          signal: controller.signal,
        });
        if (!Array.isArray(result?.items) || !result?.pagination) {
          throw new Error("The API returned an unexpected event list.");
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
          error: error.message || "Unable to load events.",
        });
      }
    }

    loadEvents();
    return () => controller.abort();
  }, [page, filters, reloadKey]);

  useEffect(() => {
    if (!selectedEventId) return undefined;
    const controller = new AbortController();

    async function loadDetails() {
      try {
        const event = await apiRequest(
          `/bookings/events/${encodeURIComponent(selectedEventId)}`,
          { authenticated: true, signal: controller.signal },
        );
        setDetailsState({ status: "success", event, error: "" });
      } catch (error) {
        if (error?.name === "AbortError" || controller.signal.aborted) return;
        setDetailsState({
          status: "error",
          event: null,
          error: error.message || "Unable to load event details.",
        });
      }
    }

    loadDetails();
    return () => controller.abort();
  }, [selectedEventId, detailsRetry]);

  function reload() {
    setReloadKey((value) => value + 1);
  }

  function openEvent(id) {
    setDetailsState({ status: "loading", event: null, error: "" });
    setSelectedEventId(id);
  }

  function retryDetails() {
    setDetailsState({ status: "loading", event: null, error: "" });
    setDetailsRetry((value) => value + 1);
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
      eventStatus: draft.eventStatus,
      eventDateFrom: draft.eventDateFrom,
      eventDateTo: draft.eventDateTo,
    });
  }

  function clearFilters() {
    const emptyFilters = {
      search: "",
      eventStatus: "",
      eventDateFrom: "",
      eventDateTo: "",
    };
    setDraft(emptyFilters);
    setFilters(emptyFilters);
    setPage(1);
  }

  async function saveProgress(event, status) {
    if (actionPending) return;
    setActionPending(true);
    try {
      await apiRequest(`/bookings/events/${encodeURIComponent(event.id)}/progress`, {
        method: "PATCH",
        body: { eventStatus: status },
        authenticated: true,
      });
      toast.success(`Event status updated to ${formatStatus(status)}.`);
      setCompletionEvent(null);
      reload();
      if (selectedEventId) retryDetails();
    } catch (error) {
      toast.error(error.message || "Event progress could not be updated.");
    } finally {
      setActionPending(false);
    }
  }

  function requestProgressUpdate(event, status) {
    if (status === "completed") {
      setCompletionEvent(event);
      return;
    }
    saveProgress(event, status);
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
            Event Management
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">
            Track confirmed events and advance each one through its preparation milestones.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          onClick={reload}
          disabled={listState.status === "loading"}
          aria-label="Refresh events"
          className="gap-2 self-start sm:self-auto"
        >
          <RefreshCw size={15} aria-hidden="true" />
          Refresh
        </Button>
      </header>

      <form
        onSubmit={applyFilters}
        className="grid gap-3 rounded-2xl border border-border/80 bg-card p-4 sm:grid-cols-2 lg:grid-cols-[minmax(190px,1.2fr)_minmax(160px,0.8fr)_minmax(145px,0.75fr)_minmax(145px,0.75fr)_auto_auto] lg:items-end"
      >
        <label className="block space-y-1.5">
          <span className="text-sm font-medium text-foreground">Search events</span>
          <span className="relative block">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <input
              type="search"
              value={draft.search}
              maxLength={100}
              onChange={(event) => setDraft((current) => ({ ...current, search: event.target.value }))}
              placeholder="Customer, package, location"
              className="min-h-10 w-full rounded-xl border border-input bg-background pl-9 pr-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
            />
          </span>
        </label>
        <label className="block space-y-1.5">
          <span className="text-sm font-medium text-foreground">Event status</span>
          <select
            value={draft.eventStatus}
            onChange={(event) => setDraft((current) => ({ ...current, eventStatus: event.target.value }))}
            className="min-h-10 w-full rounded-xl border border-input bg-background px-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
          >
            <option value="">Confirmed &amp; ongoing</option>
            {eventStatuses.map((status) => (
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
        <EventError message={`Events could not be loaded: ${listState.error}`} onRetry={reload} />
      ) : (
        <section className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-sm">
          <div className="flex flex-col gap-1 border-b border-border/70 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-semibold text-foreground">Your events</h2>
              <p className="mt-1 text-xs text-muted-foreground">
                {pagination
                  ? `${pagination.totalCount.toLocaleString("en-BD")} ${
                    pagination.totalCount === 1 ? "event" : "events"
                  }`
                  : "Loading events"}
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Clock3 size={14} aria-hidden="true" />
              Payment is available after completion
            </div>
          </div>
          <EventList
            items={listState.items}
            status={listState.status}
            onView={openEvent}
            onProgress={requestProgressUpdate}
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

      {selectedEventId && (
        <EventDetails
          state={detailsState}
          onClose={() => setSelectedEventId(null)}
          onRetry={retryDetails}
          onProgress={requestProgressUpdate}
          actionPending={actionPending}
        />
      )}
      <CompletionConfirmation
        event={completionEvent}
        pending={actionPending}
        onCancel={() => setCompletionEvent(null)}
        onConfirm={() => saveProgress(completionEvent, "completed")}
      />
    </div>
  );
}
