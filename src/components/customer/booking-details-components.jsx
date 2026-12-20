import Link from "next/link";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Circle,
  Clock3,
  CreditCard,
  ImageOff,
  LoaderCircle,
  MapPin,
  RefreshCw,
  Utensils,
  UsersRound,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { BookingStatusBadge } from "./dashboard-components";
import { PaymentStatusBadge } from "./customer-bookings";

const dateFormatter = new Intl.DateTimeFormat("en-BD", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});
const currencyFormatter = new Intl.NumberFormat("en-BD", {
  style: "currency",
  currency: "BDT",
  maximumFractionDigits: 2,
});
const numberFormatter = new Intl.NumberFormat("en-BD");
const paymentAttemptStyles = {
  pending: "bg-amber-500/15 text-amber-900 dark:text-amber-200",
  paid: "bg-emerald-500/10 text-emerald-800 dark:text-emerald-300",
  failed: "bg-destructive/10 text-destructive",
  cancelled: "bg-muted text-muted-foreground",
  refunded: "bg-sky-500/10 text-sky-800 dark:text-sky-300",
};

function formatDate(value) {
  if (!value) return "Not available";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Not available" : dateFormatter.format(date);
}

function getHttpImageUrl(value) {
  if (typeof value !== "string" || !value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:" ? url.href : null;
  } catch {
    return null;
  }
}

function PackageImage({ images, name, className = "" }) {
  const image = Array.isArray(images)
    ? images.map(getHttpImageUrl).find(Boolean)
    : null;

  return (
    <div
      role="img"
      aria-label={image ? `${name} package` : `No image available for ${name}`}
      className={`relative flex items-center justify-center overflow-hidden bg-muted text-muted-foreground ${className}`}
    >
      {image ? (
        <span
          aria-hidden="true"
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: `url("${image}")` }}
        />
      ) : (
        <ImageOff size={25} strokeWidth={1.5} aria-hidden="true" />
      )}
    </div>
  );
}

function PaymentAttemptBadge({ status }) {
  if (!status || !paymentAttemptStyles[status]) return null;
  const label = status.charAt(0).toUpperCase() + status.slice(1);
  return (
    <span className={`inline-flex min-h-7 items-center rounded-full px-2.5 text-xs font-semibold ${paymentAttemptStyles[status]}`}>
      {label}
    </span>
  );
}

export function BookingDetailsHeader({ booking }) {
  return (
    <header className="space-y-4">
      <Link
        href="/dashboard/customer/bookings"
        className="inline-flex min-h-9 items-center gap-2 rounded-lg px-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
      >
        <ArrowLeft size={16} aria-hidden="true" />
        Back to bookings
      </Link>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-primary">
            Booking details
          </p>
          <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            {booking.package.name}
          </h1>
          <p className="mt-2 break-all font-mono text-xs text-muted-foreground">
            Booking ID: {booking.id}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <BookingStatusBadge status={booking.bookingStatus} />
          <PaymentStatusBadge status={booking.paymentStatus} />
        </div>
      </div>
    </header>
  );
}

export function BookingProgressTimeline({ booking }) {
  const terminalStatus = booking.bookingStatus === "rejected"
    || booking.bookingStatus === "cancelled";

  if (terminalStatus) {
    return (
      <section
        className="rounded-2xl border border-border/75 bg-card p-5 shadow-sm sm:p-6"
        aria-labelledby="booking-progress-title"
      >
        <h2 id="booking-progress-title" className="text-base font-semibold text-foreground">
          Booking progress
        </h2>
        <div className="mt-4 rounded-xl bg-muted/50 p-4">
          <BookingStatusBadge status={booking.bookingStatus} />
          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            {booking.bookingStatus === "rejected"
              ? "This request was not accepted. The event preparation timeline does not apply."
              : "This booking was cancelled. The event preparation timeline has ended."}
          </p>
          <p className="mt-2 text-xs text-muted-foreground">
            Requested {formatDate(booking.createdAt)}
          </p>
        </div>
      </section>
    );
  }

  const stages = [
    { key: "pending", label: "Pending", description: "Your booking request was received." },
    { key: "confirmed", label: "Confirmed", description: "The booking has been confirmed." },
    { key: "preparation", label: "Preparation", description: "The catering team is preparing for your event." },
    { key: "in_progress", label: "In progress", description: "Your event is underway." },
    { key: "completed", label: "Completed", description: "The event has been completed." },
  ];
  const status = booking.eventStatus
    || (booking.bookingStatus === "confirmed" ? "confirmed" : null)
    || (booking.bookingStatus === "completed" ? "completed" : null)
    || "pending";
  const currentIndex = stages.findIndex((stage) => stage.key === status);
  const activeIndex = currentIndex < 0 ? 0 : currentIndex;

  return (
    <section
      className="rounded-2xl border border-border/75 bg-card p-5 shadow-sm sm:p-6"
      aria-labelledby="booking-progress-title"
    >
      <div>
        <h2 id="booking-progress-title" className="text-base font-semibold text-foreground">
          Booking progress
        </h2>
        <p className="mt-1 text-xs text-muted-foreground">
          Current stage: <span className="font-semibold text-foreground">{stages[activeIndex].label}</span>
        </p>
      </div>

      <ol className="mt-5 space-y-0">
        {stages.map((stage, index) => {
          const isComplete = index < activeIndex;
          const isCurrent = index === activeIndex;
          return (
            <li key={stage.key} className="relative flex gap-3 pb-5 last:pb-0">
              {index < stages.length - 1 && (
                <span
                  aria-hidden="true"
                  className={`absolute left-[13px] top-7 h-[calc(100%-1rem)] w-px ${
                    isComplete ? "bg-primary/45" : "bg-border"
                  }`}
                />
              )}
              <span
                className={`relative z-10 flex size-7 shrink-0 items-center justify-center rounded-full border ${
                  isComplete
                    ? "border-primary bg-primary text-primary-foreground"
                    : isCurrent
                      ? "border-primary bg-primary/10 text-primary ring-4 ring-primary/8"
                      : "border-border bg-background text-muted-foreground"
                }`}
                aria-label={isComplete ? "Completed stage" : isCurrent ? "Current stage" : "Upcoming stage"}
              >
                {isComplete ? (
                  <Check size={14} aria-hidden="true" />
                ) : isCurrent ? (
                  <CheckCircle2 size={15} aria-hidden="true" />
                ) : (
                  <Circle size={10} aria-hidden="true" />
                )}
              </span>
              <div className="min-w-0 pt-0.5">
                <p className={`text-sm font-semibold ${isCurrent ? "text-primary" : isComplete ? "text-foreground" : "text-muted-foreground"}`}>
                  {stage.label}
                  {isCurrent && <span className="ml-2 text-[10px] font-semibold uppercase tracking-wide">Current</span>}
                </p>
                <p className="mt-1 text-xs leading-5 text-muted-foreground">{stage.description}</p>
                {stage.key === "pending" && booking.createdAt && (
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    Request received {formatDate(booking.createdAt)}
                  </p>
                )}
              </div>
            </li>
          );
        })}
      </ol>
      <p className="mt-5 border-t border-border/60 pt-4 text-[11px] leading-5 text-muted-foreground">
        Stage transition dates are not included in the booking record.
      </p>
    </section>
  );
}

export function PackageDetailsCard({
  booking,
  packageState,
}) {
  const currentPackage = packageState.status === "ready" ? packageState.data : null;
  const packageName = currentPackage?.name || booking.package.name;
  const images = currentPackage?.images || booking.package.images;
  const description = currentPackage?.description || booking.package.description;
  const pricePerPerson = currentPackage?.pricePerPerson ?? booking.package.pricePerPerson;
  const minimumGuestCount = currentPackage?.minimumGuestCount
    ?? booking.package.minimumGuestCount;

  return (
    <section
      className="overflow-hidden rounded-2xl border border-border/75 bg-card shadow-sm"
      aria-labelledby="package-details-title"
    >
      <PackageImage
        images={images}
        name={packageName}
        className="aspect-[16/8] w-full sm:aspect-[16/7]"
      />
      <div className="p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="package-details-title" className="text-base font-semibold text-foreground">
            {packageName}
          </h2>
          <span className="rounded-full bg-accent/35 px-3 py-1 text-[11px] font-semibold text-foreground">
            {packageState.status === "ready"
              ? packageState.categoryName || "Category unavailable"
              : "Category unavailable"}
          </span>
        </div>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">
          {description || "Package description is not available in this booking record."}
        </p>

        <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-border/60 pt-5">
          <div>
            <dt className="text-xs text-muted-foreground">
              Current price per person
            </dt>
            <dd className="mt-1 text-sm font-semibold text-foreground">
              {typeof pricePerPerson === "number"
                ? currencyFormatter.format(pricePerPerson)
                : "Not available"}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">
              Current minimum guest count
            </dt>
            <dd className="mt-1 text-sm font-semibold text-foreground">
              {Number.isInteger(minimumGuestCount)
                ? numberFormatter.format(minimumGuestCount)
                : "Not available"}
            </dd>
          </div>
        </dl>

        <p className="mt-5 rounded-xl bg-muted/50 p-3 text-xs leading-5 text-muted-foreground">
          The booking record does not contain a package snapshot. Extended details, when available, are from the current public listing and may have changed since booking.
        </p>
        {packageState.message && (
          <p role="status" className="mt-3 text-xs leading-5 text-muted-foreground">
            {packageState.message}
          </p>
        )}
      </div>
    </section>
  );
}

export function MenuItemsList({ packageState }) {
  const packageData = packageState.status === "ready" ? packageState.data : null;
  const items = packageData?.menuItems;

  return (
    <section
      className="rounded-2xl border border-border/75 bg-card p-5 shadow-sm sm:p-6"
      aria-labelledby="menu-items-title"
    >
      <div className="flex items-center gap-2">
        <Utensils size={17} className="text-primary" aria-hidden="true" />
        <h2 id="menu-items-title" className="text-base font-semibold text-foreground">
          Included menu items
        </h2>
      </div>
      {packageState.status === "loading" ? (
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {[0, 1].map((item) => (
            <div key={item} className="h-24 animate-pulse rounded-xl bg-muted/70" />
          ))}
        </div>
      ) : Array.isArray(items) && items.length > 0 ? (
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {items.map((item, index) => {
            const image = getHttpImageUrl(item.image);
            return (
              <li key={item.id || item._id || `${item.name}-${index}`} className="flex gap-3 rounded-xl border border-border/70 p-3">
                {image ? (
                  <span
                    role="img"
                    aria-label={`${item.name} image`}
                    className="size-16 shrink-0 rounded-lg bg-cover bg-center"
                    style={{ backgroundImage: `url("${image}")` }}
                  />
                ) : (
                  <span
                    role="img"
                    aria-label={`No image available for ${item.name}`}
                    className="flex size-16 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground"
                  >
                    <Utensils size={18} aria-hidden="true" />
                  </span>
                )}
                <div className="min-w-0">
                  <p className="font-semibold text-sm text-foreground">{item.name}</p>
                  <p className="mt-1 text-[10px] font-semibold uppercase tracking-wide text-primary">
                    {item.foodCategory}
                  </p>
                  <p className="mt-1 line-clamp-2 text-xs leading-5 text-muted-foreground">
                    {item.description}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      ) : packageState.status === "ready" ? (
        <p className="mt-3 text-sm leading-6 text-muted-foreground">
          No menu items are listed in the current package details.
        </p>
      ) : (
        <p className="mt-3 text-sm leading-6 text-muted-foreground">
          Menu items are not included in the booking record, and the current package listing is unavailable.
        </p>
      )}
    </section>
  );
}

export function EventInformationCard({ booking, eventDetails }) {
  return (
    <section
      className="rounded-2xl border border-border/75 bg-card p-5 shadow-sm sm:p-6"
      aria-labelledby="event-information-title"
    >
      <h2 id="event-information-title" className="text-base font-semibold text-foreground">
        Event information
      </h2>
      <dl className="mt-4 grid gap-4 sm:grid-cols-2">
        <div className="flex items-start gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/8 text-primary">
            <Clock3 size={17} aria-hidden="true" />
          </span>
          <div>
            <dt className="text-xs text-muted-foreground">Event date</dt>
            <dd className="mt-1 text-sm font-semibold text-foreground">{formatDate(booking.eventDate)}</dd>
          </div>
        </div>
        <div className="flex items-start gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/8 text-primary">
            <MapPin size={17} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <dt className="text-xs text-muted-foreground">Event location</dt>
            <dd className="mt-1 break-words text-sm font-semibold text-foreground">
              {booking.eventLocation || "Not provided"}
            </dd>
          </div>
        </div>
        <div className="flex items-start gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/8 text-primary">
            <UsersRound size={17} aria-hidden="true" />
          </span>
          <div>
            <dt className="text-xs text-muted-foreground">Guest count</dt>
            <dd className="mt-1 text-sm font-semibold text-foreground">
              {numberFormatter.format(booking.guestCount)}
            </dd>
          </div>
        </div>
        <div className="flex items-start gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/8 text-primary">
            <CreditCard size={17} aria-hidden="true" />
          </span>
          <div>
            <dt className="text-xs text-muted-foreground">Event type</dt>
            <dd className="mt-1 text-sm font-semibold text-foreground">
              {eventDetails.eventType || "Not specified"}
            </dd>
          </div>
        </div>
      </dl>
      <div className="mt-5 border-t border-border/60 pt-4">
        <h3 className="text-xs font-semibold text-foreground">Special instructions</h3>
        <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-muted-foreground">
          {eventDetails.specialInstructions || "No special instructions provided."}
        </p>
      </div>
    </section>
  );
}

export function BookingPriceBreakdown({ booking }) {
  const effectivePrice = booking.guestCount > 0
    ? booking.totalPrice / booking.guestCount
    : null;

  return (
    <section
      className="rounded-2xl border border-border/75 bg-card p-5 shadow-sm sm:p-6"
      aria-labelledby="price-breakdown-title"
    >
      <h2 id="price-breakdown-title" className="text-base font-semibold text-foreground">
        Price breakdown
      </h2>
      <dl className="mt-4 space-y-3">
        <div className="flex items-start justify-between gap-4 text-sm">
          <dt className="text-muted-foreground">Price per person at booking</dt>
          <dd className="shrink-0 font-medium tabular-nums text-foreground">
            {effectivePrice === null ? "Not available" : currencyFormatter.format(effectivePrice)}
          </dd>
        </div>
        <div className="flex items-start justify-between gap-4 text-sm">
          <dt className="text-muted-foreground">Guest count</dt>
          <dd className="shrink-0 font-medium tabular-nums text-foreground">
            {numberFormatter.format(booking.guestCount)}
          </dd>
        </div>
        <div className="flex items-start justify-between gap-4 border-t border-border/60 pt-4">
          <dt className="text-sm font-semibold text-foreground">Total booking amount</dt>
          <dd className="shrink-0 text-lg font-semibold tabular-nums text-foreground">
            {currencyFormatter.format(booking.totalPrice)}
          </dd>
        </div>
      </dl>
      <p className="mt-4 text-xs leading-5 text-muted-foreground">
        The total is the amount saved on this booking. It is not recalculated from the current package listing.
      </p>
    </section>
  );
}

export function PayNowButton({ pending, onPay }) {
  return (
    <Button
      type="button"
      onClick={onPay}
      disabled={pending}
      className="min-h-11 gap-2"
    >
      {pending
        ? <LoaderCircle size={16} className="animate-spin" aria-hidden="true" />
        : <CreditCard size={16} aria-hidden="true" />}
      {pending ? "Preparing secure checkout…" : "Pay now"}
    </Button>
  );
}

export function PaymentInformationCard({
  booking,
  payment,
}) {
  const latestPayment = payment.latestPayment;
  const paymentAmount = typeof latestPayment?.amount === "number"
    ? latestPayment.amount
    : booking.totalPrice;
  const paymentDate = payment.paymentStatus === "paid"
    ? latestPayment?.paymentDate
    : null;

  return (
    <section
      className="rounded-2xl border border-border/75 bg-card p-5 shadow-sm sm:p-6"
      aria-labelledby="payment-information-title"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 id="payment-information-title" className="text-base font-semibold text-foreground">
          Payment information
        </h2>
        <PaymentStatusBadge status={payment.paymentStatus} />
      </div>
      <dl className="mt-4 grid gap-x-5 gap-y-4 sm:grid-cols-2">
        <div>
          <dt className="text-xs text-muted-foreground">
            {latestPayment
              ? "Latest payment amount"
              : payment.paymentStatus === "paid"
                ? "Recorded booking amount"
                : "Amount due"}
          </dt>
          <dd className="mt-1 text-sm font-semibold tabular-nums text-foreground">
            {currencyFormatter.format(paymentAmount)}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Payment method</dt>
          <dd className="mt-1 break-words text-sm font-medium text-foreground">
            {latestPayment?.paymentMethod || "Not recorded"}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Transaction ID</dt>
          <dd className="mt-1 break-all font-mono text-xs text-foreground">
            {latestPayment?.transactionId || "Not recorded"}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Payment date</dt>
          <dd className="mt-1 text-sm font-medium text-foreground">
            {payment.paymentStatus === "paid"
              ? formatDate(paymentDate)
              : "Not paid"}
          </dd>
        </div>
      </dl>

      {latestPayment && (
        <p className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
          Latest attempt
          <PaymentAttemptBadge status={latestPayment.paymentStatus} />
        </p>
      )}

    </section>
  );
}

export function BookingActions({
  booking,
  canPay,
  checkoutPending,
  cancelPending,
  onPay,
  onCancel,
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {canPay && <PayNowButton pending={checkoutPending} onPay={onPay} />}
      {onCancel && (
        <Button
          type="button"
          variant="destructive"
          onClick={() => onCancel(booking)}
          disabled={cancelPending}
        >
          Cancel booking
        </Button>
      )}
    </div>
  );
}

export function BookingDetailsSkeleton() {
  return (
    <div aria-label="Loading booking details" aria-busy="true" className="space-y-6">
      <div className="h-28 animate-pulse rounded-2xl bg-card" />
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="h-72 animate-pulse rounded-2xl bg-card" />
        <div className="h-72 animate-pulse rounded-2xl bg-card" />
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="h-56 animate-pulse rounded-2xl bg-card" />
        <div className="h-56 animate-pulse rounded-2xl bg-card" />
      </div>
    </div>
  );
}

export function BookingDetailsNotFound() {
  return (
    <div className="rounded-2xl border border-border/75 bg-card px-5 py-14 text-center shadow-sm sm:px-8">
      <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
        <ImageOff size={22} aria-hidden="true" />
      </span>
      <h1 className="mt-4 text-xl font-semibold text-foreground">Booking not found</h1>
      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted-foreground">
        This booking may be unavailable or may not belong to your account.
      </p>
      <Link
        href="/dashboard/customer/bookings"
        className="mt-5 inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/85"
      >
        <ArrowLeft size={15} aria-hidden="true" />
        Return to bookings
      </Link>
    </div>
  );
}

export function BookingDetailsError({ message, onRetry }) {
  return (
    <div
      role="alert"
      className="flex flex-col gap-4 rounded-2xl border border-destructive/25 bg-destructive/5 p-5 sm:flex-row sm:items-center sm:justify-between"
    >
      <div>
        <h1 className="text-base font-semibold text-foreground">Booking details couldn&apos;t load</h1>
        <p className="mt-1 text-sm leading-6 text-muted-foreground">{message}</p>
      </div>
      <Button type="button" variant="outline" onClick={onRetry} className="gap-2">
        <RefreshCw size={15} aria-hidden="true" />
        Retry
      </Button>
    </div>
  );
}
