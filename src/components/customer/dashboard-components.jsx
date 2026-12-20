import React from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronUp,
  Clock3,
  CreditCard,
  MapPin,
  UsersRound,
} from "lucide-react";
import { Button } from "@/components/ui/button";

const numberFormatter = new Intl.NumberFormat("en-BD");
const dateFormatter = new Intl.DateTimeFormat("en-BD", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});
const currencyFormatter = new Intl.NumberFormat("en-BD", {
  style: "currency",
  currency: "BDT",
  maximumFractionDigits: 0,
});

const statusStyles = {
  pending: "bg-amber-500/15 text-amber-900 dark:text-amber-200",
  confirmed: "bg-primary/10 text-primary",
  completed: "bg-emerald-500/10 text-emerald-800 dark:text-emerald-300",
  rejected: "bg-destructive/10 text-destructive",
  cancelled: "bg-muted text-muted-foreground",
  paid: "bg-emerald-500/10 text-emerald-800 dark:text-emerald-300",
  due: "bg-amber-500/15 text-amber-900 dark:text-amber-200",
  not_due: "bg-muted text-muted-foreground",
};

function formatStatus(status) {
  return status.replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function formatDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date unavailable";
  return dateFormatter.format(date);
}

export function DashboardStatCard({ label, value, detail, icon: Icon, format }) {
  const displayValue = format === "currency"
    ? currencyFormatter.format(value)
    : numberFormatter.format(value);

  return (
    <article className="group rounded-2xl border border-border/75 bg-card p-5 shadow-[0_8px_28px_rgba(29,48,36,0.035)] transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/25 hover:shadow-[0_14px_36px_rgba(29,48,36,0.08)] sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/8 text-primary transition-colors group-hover:bg-primary/12">
          <Icon size={20} aria-hidden="true" />
        </div>
        <span className="mt-1 size-2 rounded-full bg-accent" aria-hidden="true" />
      </div>
      <p className="mt-5 text-sm font-medium text-muted-foreground">{label}</p>
      <p className="mt-1 truncate text-2xl font-semibold tracking-tight text-foreground sm:text-[1.75rem]">
        {displayValue}
      </p>
      <p className="mt-1 text-xs text-muted-foreground">{detail}</p>
    </article>
  );
}

export function BookingStatusBadge({ status }) {
  const style = statusStyles[status] || "bg-muted text-muted-foreground";
  const isPaid = status === "paid";

  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold ${style}`}>
      {isPaid && <Check size={12} aria-hidden="true" />}
      {formatStatus(status)}
    </span>
  );
}

function BookingDetails({ booking }) {
  return (
    <div className="grid gap-3 rounded-xl bg-muted/45 p-4 text-xs sm:grid-cols-3">
      <p className="flex min-w-0 items-start gap-2 text-muted-foreground">
        <MapPin size={14} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
        <span className="min-w-0">
          <span className="block font-medium text-foreground">Event location</span>
          <span className="mt-0.5 block break-words">{booking.eventLocation || "Not provided"}</span>
        </span>
      </p>
      <p className="flex min-w-0 items-start gap-2 text-muted-foreground">
        <CalendarDays size={14} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
        <span className="min-w-0">
          <span className="block font-medium text-foreground">Requested</span>
          <span className="mt-0.5 block">{booking.createdAt ? formatDate(booking.createdAt) : "Date unavailable"}</span>
        </span>
      </p>
      <p className="flex min-w-0 items-start gap-2 text-muted-foreground">
        <CreditCard size={14} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
        <span className="min-w-0">
          <span className="block font-medium text-foreground">Payment</span>
          <span className="mt-1 block"><BookingStatusBadge status={booking.paymentStatus} /></span>
        </span>
      </p>
    </div>
  );
}

export function RecentBookings({ bookings }) {
  const [activeBookingId, setActiveBookingId] = React.useState(null);

  function toggleDetails(bookingId) {
    setActiveBookingId((current) => current === bookingId ? null : bookingId);
  }

  return (
    <section
      className="overflow-hidden rounded-2xl border border-border/75 bg-card shadow-[0_8px_28px_rgba(29,48,36,0.035)]"
      aria-labelledby="recent-bookings-title"
    >
      <div className="flex flex-col gap-3 border-b border-border/70 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <h2 id="recent-bookings-title" className="text-base font-semibold text-foreground">
            Recent bookings
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Your latest event plans, all in one place.
          </p>
        </div>
        <Link
          href="/dashboard/customer/bookings"
          className="inline-flex min-h-9 items-center gap-1.5 self-start rounded-lg px-3 text-xs font-semibold text-primary transition-colors hover:bg-primary/8 sm:self-auto"
        >
          All bookings
          <ArrowUpRight size={14} aria-hidden="true" />
        </Link>
      </div>

      {bookings.length === 0 ? (
        <DashboardEmptyState />
      ) : (
        <>
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[790px] border-collapse text-left text-sm">
              <thead>
                <tr className="bg-muted/35 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  <th scope="col" className="px-6 py-3.5">Package</th>
                  <th scope="col" className="px-4 py-3.5">Event date</th>
                  <th scope="col" className="px-4 py-3.5 text-right">Guests</th>
                  <th scope="col" className="px-4 py-3.5 text-right">Amount</th>
                  <th scope="col" className="px-4 py-3.5">Booking</th>
                  <th scope="col" className="px-4 py-3.5">Payment</th>
                  <th scope="col" className="px-4 py-3.5"><span className="sr-only">Details</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {bookings.map((booking) => {
                  const isOpen = activeBookingId === booking.id;
                  return (
                    <React.Fragment key={booking.id}>
                      <tr className="transition-colors hover:bg-muted/20">
                        <th scope="row" className="max-w-56 px-6 py-4 font-medium text-foreground">
                          <span className="block truncate">{booking.package.name}</span>
                        </th>
                        <td className="whitespace-nowrap px-4 py-4 text-muted-foreground">{formatDate(booking.eventDate)}</td>
                        <td className="whitespace-nowrap px-4 py-4 text-right tabular-nums text-muted-foreground">{numberFormatter.format(booking.guestCount)}</td>
                        <td className="whitespace-nowrap px-4 py-4 text-right font-medium tabular-nums text-foreground">{currencyFormatter.format(booking.totalPrice)}</td>
                        <td className="px-4 py-4"><BookingStatusBadge status={booking.bookingStatus} /></td>
                        <td className="px-4 py-4"><BookingStatusBadge status={booking.paymentStatus} /></td>
                        <td className="px-4 py-4">
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            aria-expanded={isOpen}
                            aria-controls={`booking-details-${booking.id}`}
                            onClick={() => toggleDetails(booking.id)}
                            className="gap-1.5 text-xs text-primary"
                          >
                            {isOpen ? "Hide summary" : "Quick summary"}
                            {isOpen ? <ChevronUp size={14} aria-hidden="true" /> : <ChevronDown size={14} aria-hidden="true" />}
                          </Button>
                          <Link
                            href={`/dashboard/customer/bookings/${encodeURIComponent(booking.id)}`}
                            className="inline-flex min-h-9 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-primary transition-colors hover:bg-primary/8"
                          >
                            View details
                            <ArrowUpRight size={13} aria-hidden="true" />
                          </Link>
                        </td>
                      </tr>
                      {isOpen && (
                        <tr id={`booking-details-${booking.id}`}>
                          <td colSpan={7} className="px-6 pb-4">
                            <BookingDetails booking={booking} />
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="divide-y divide-border/60 md:hidden">
            {bookings.map((booking) => {
              const isOpen = activeBookingId === booking.id;
              return (
                <article key={booking.id} className="space-y-4 p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-semibold text-foreground">{booking.package.name}</h3>
                      <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                        <CalendarDays size={13} aria-hidden="true" />
                        {formatDate(booking.eventDate)}
                      </p>
                    </div>
                    <span className="shrink-0 text-sm font-semibold tabular-nums text-foreground">
                      {currencyFormatter.format(booking.totalPrice)}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <BookingStatusBadge status={booking.bookingStatus} />
                    <BookingStatusBadge status={booking.paymentStatus} />
                    <span className="ml-auto flex items-center gap-1 text-xs text-muted-foreground">
                      <UsersRound size={13} aria-hidden="true" />
                      {numberFormatter.format(booking.guestCount)}
                    </span>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    aria-expanded={isOpen}
                    aria-controls={`mobile-booking-details-${booking.id}`}
                    onClick={() => toggleDetails(booking.id)}
                    className="gap-1.5 px-0 text-xs text-primary hover:bg-transparent"
                  >
                    {isOpen ? "Hide summary" : "Quick summary"}
                    {isOpen ? <ChevronUp size={14} aria-hidden="true" /> : <ChevronDown size={14} aria-hidden="true" />}
                  </Button>
                  <Link
                    href={`/dashboard/customer/bookings/${encodeURIComponent(booking.id)}`}
                    className="inline-flex min-h-9 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-primary transition-colors hover:bg-primary/8"
                  >
                    View details
                    <ArrowUpRight size={13} aria-hidden="true" />
                  </Link>
                  {isOpen && (
                    <div id={`mobile-booking-details-${booking.id}`}>
                      <BookingDetails booking={booking} />
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-5" aria-label="Loading customer dashboard">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {Array.from({ length: 5 }, (_, index) => (
          <div key={index} className="h-44 animate-pulse rounded-2xl border border-border/70 bg-card" />
        ))}
      </div>
      <div className="h-72 animate-pulse rounded-2xl border border-border/70 bg-card" />
    </div>
  );
}

export function DashboardEmptyState() {
  return (
    <div className="px-5 py-14 text-center sm:px-8">
      <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-primary/8 text-primary">
        <Clock3 size={22} aria-hidden="true" />
      </span>
      <h3 className="mt-4 text-sm font-semibold text-foreground">No bookings yet</h3>
      <p className="mx-auto mt-1 max-w-sm text-sm leading-6 text-muted-foreground">
        Your catering plans will appear here once you request a package.
      </p>
      <Link
        href="/dashboard/customer/packages"
        className="mt-5 inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/85"
      >
        Explore packages
        <ArrowUpRight size={15} aria-hidden="true" />
      </Link>
    </div>
  );
}
