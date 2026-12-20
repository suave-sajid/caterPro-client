"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Check,
  Clock3,
  MapPin,
  ShieldCheck,
  Sparkles,
  UsersRound,
} from "lucide-react";
import { toast } from "sonner";
import { ApiError, apiRequest } from "@/lib/api-client";

const OBJECT_ID_PATTERN = /^[a-f\d]{24}$/i;
const MAX_GUEST_COUNT = 100000;
const eventTypes = [
  "Wedding",
  "Corporate event",
  "Birthday celebration",
  "Private party",
  "Religious celebration",
  "Other",
];
const currencyFormatter = new Intl.NumberFormat("en-BD", {
  style: "currency",
  currency: "BDT",
  maximumFractionDigits: 0,
});

function getLocalDateValue(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function FieldError({ id, children }) {
  if (!children) return null;

  return (
    <p id={id} className="mt-2 text-xs font-medium text-destructive">
      {children}
    </p>
  );
}

function BookingLoading() {
  return (
    <div
      aria-label="Loading booking form"
      aria-busy="true"
      className="mx-auto grid max-w-6xl gap-8 px-5 py-12 sm:px-8 lg:grid-cols-[minmax(0,1.25fr)_minmax(320px,0.8fr)] lg:px-12"
    >
      <div className="space-y-5">
        <div className="h-8 w-40 animate-pulse rounded bg-secondary" />
        <div className="h-14 w-3/4 animate-pulse rounded bg-secondary" />
        <div className="h-[520px] animate-pulse rounded-3xl bg-secondary" />
      </div>
      <div className="h-80 animate-pulse rounded-3xl bg-secondary" />
    </div>
  );
}

export default function BookingRequest({ packageId }) {
  const router = useRouter();
  const today = useMemo(() => getLocalDateValue(new Date()), []);
  const [retry, setRetry] = useState(0);
  const [packageState, setPackageState] = useState({
    status: OBJECT_ID_PATTERN.test(packageId) ? "loading" : "notFound",
    cateringPackage: null,
    error: "",
  });
  const [eventType, setEventType] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [eventLocation, setEventLocation] = useState("");
  const [guestCount, setGuestCount] = useState("");
  const [specialRequirements, setSpecialRequirements] = useState("");
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!OBJECT_ID_PATTERN.test(packageId)) return undefined;

    const controller = new AbortController();

    async function loadPackage() {
      try {
        const cateringPackage = await apiRequest(
          `/packages/${encodeURIComponent(packageId)}`,
          { signal: controller.signal },
        );

        if (!cateringPackage || cateringPackage.status !== "published") {
          setPackageState({ status: "notFound", cateringPackage: null, error: "" });
          return;
        }

        setPackageState({ status: "success", cateringPackage, error: "" });
        setGuestCount((current) => current || String(cateringPackage.minimumGuestCount));
      } catch (error) {
        if (error?.name === "AbortError") return;
        if (error.status === 404) {
          setPackageState({ status: "notFound", cateringPackage: null, error: "" });
          return;
        }
        setPackageState({
          status: "error",
          cateringPackage: null,
          error: error.message,
        });
      }
    }

    loadPackage();
    return () => controller.abort();
  }, [packageId, retry]);

  if (packageState.status === "loading") return <BookingLoading />;

  if (packageState.status === "notFound") {
    return (
      <main className="mx-auto max-w-2xl px-5 py-24 text-center sm:px-8">
        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-amber-800 dark:text-amber-300">
          Package unavailable
        </p>
        <h1 className="mt-3 font-serif text-4xl font-medium tracking-[-0.05em] text-foreground">
          This package can&apos;t be booked
        </h1>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">
          It may have been removed or is no longer available.
        </p>
        <Link
          href="/packages"
          className="mt-7 inline-flex min-h-11 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          Browse packages
        </Link>
      </main>
    );
  }

  if (packageState.status === "error") {
    return (
      <main
        role="alert"
        className="mx-auto max-w-2xl px-5 py-24 text-center sm:px-8"
      >
        <h1 className="font-serif text-3xl font-medium tracking-[-0.04em] text-foreground">
          Booking details couldn&apos;t load
        </h1>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">
          {packageState.error}
        </p>
        <button
          type="button"
          onClick={() => {
            setPackageState((current) => ({ ...current, status: "loading" }));
            setRetry((current) => current + 1);
          }}
          className="mt-7 inline-flex min-h-11 items-center justify-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
        >
          Try again
        </button>
      </main>
    );
  }

  const cateringPackage = packageState.cateringPackage;
  const pricePerPerson = Number(cateringPackage.pricePerPerson);
  const minimumGuestCount = Number(cateringPackage.minimumGuestCount);
  const numericGuestCount = Number(guestCount);
  const estimatedTotal = Number.isInteger(numericGuestCount)
    && numericGuestCount > 0
    && Number.isFinite(pricePerPerson)
    ? numericGuestCount * pricePerPerson
    : null;

  async function handleSubmit(event) {
    event.preventDefault();
    if (isSubmitting) return;

    const nextErrors = {};
    if (!eventType) nextErrors.eventType = "Choose an event type.";
    if (!eventDate) {
      nextErrors.eventDate = "Choose your event date.";
    } else if (eventDate < today) {
      nextErrors.eventDate = "Your event date can’t be in the past.";
    }
    if (eventLocation.trim().length < 2) {
      nextErrors.eventLocation = "Enter an event location.";
    }
    if (!Number.isInteger(numericGuestCount) || numericGuestCount < 1) {
      nextErrors.guestCount = "Enter a whole number of guests.";
    } else if (numericGuestCount < minimumGuestCount) {
      nextErrors.guestCount = `This package requires at least ${minimumGuestCount.toLocaleString("en-BD")} guests.`;
    } else if (numericGuestCount > MAX_GUEST_COUNT) {
      nextErrors.guestCount = `Guest count must not exceed ${MAX_GUEST_COUNT.toLocaleString("en-BD")}.`;
    }

    const specialRequests = [
      `Event type: ${eventType}`,
      specialRequirements.trim(),
    ].filter(Boolean).join("\n\n");
    if (specialRequests.length > 2000) {
      nextErrors.specialRequirements =
        "Keep event type and requirements together under 2,000 characters.";
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) {
      toast.error("Please review the highlighted booking details.");
      return;
    }

    const notificationId = toast.loading("Submitting your booking request…");
    setIsSubmitting(true);

    try {
      const eventDateAtEndOfDay = new Date(`${eventDate}T23:59:59.999`);
      await apiRequest("/bookings", {
        method: "POST",
        authenticated: true,
        body: {
          packageId: cateringPackage._id,
          eventDate: eventDateAtEndOfDay.toISOString(),
          eventLocation: eventLocation.trim(),
          guestCount: numericGuestCount,
          specialRequests,
        },
      });
      toast.dismiss(notificationId);
      toast.success("Booking request received. We’ll be in touch soon.");
      router.push("/dashboard/customer/bookings");
    } catch (error) {
      toast.dismiss(notificationId);
      if (error instanceof ApiError && error.status === 401) {
        toast.error("Your sign-in has expired. Please sign in again.");
        router.push(
          `/login?returnTo=${encodeURIComponent(`/packages/${packageId}/book`)}`,
        );
        return;
      }
      toast.error(error.message || "Your booking request couldn’t be sent.");
    } finally {
      setIsSubmitting(false);
    }
  }

  const fieldClassName =
    "mt-2 min-h-12 w-full rounded-xl border border-input bg-background px-4 text-sm text-foreground shadow-sm outline-none transition focus:border-ring focus:ring-3 focus:ring-ring/15 aria-invalid:border-destructive aria-invalid:focus:ring-destructive/15";

  return (
    <main className="min-h-[65vh] bg-background">
      <div className="mx-auto max-w-[1320px] px-5 pb-16 pt-7 sm:px-8 sm:pb-20 sm:pt-10 lg:px-12">
        <nav aria-label="Breadcrumb" className="mb-8 text-xs text-muted-foreground">
          <ol className="flex flex-wrap items-center gap-2">
            <li><Link href="/" className="transition-colors hover:text-foreground">Home</Link></li>
            <li aria-hidden="true">/</li>
            <li><Link href="/packages" className="transition-colors hover:text-foreground">Catering Packages</Link></li>
            <li aria-hidden="true">/</li>
            <li>
              <Link
                href={`/packages/${encodeURIComponent(packageId)}`}
                className="transition-colors hover:text-foreground"
              >
                {cateringPackage.name}
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="font-medium text-foreground">Booking request</li>
          </ol>
        </nav>

        <header className="mb-8 max-w-3xl sm:mb-10">
          <p className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-amber-800 dark:text-amber-300">
            <Sparkles size={14} aria-hidden="true" />
            Made for your gathering
          </p>
          <h1 className="mt-3 font-serif text-4xl font-medium leading-[1.08] tracking-[-0.055em] text-foreground sm:text-5xl">
            Let&apos;s plan something memorable.
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-muted-foreground sm:text-base">
            Share a few details about your event. Your request will be sent to
            the package team for review.
          </p>
        </header>

        <div className="grid items-start gap-7 lg:grid-cols-[minmax(0,1.35fr)_minmax(330px,0.75fr)] lg:gap-9">
          <section
            aria-labelledby="event-details-heading"
            className="rounded-3xl border border-border/80 bg-card p-5 shadow-[0_18px_55px_rgba(29,48,36,0.07)] sm:p-8"
          >
            <div className="mb-7 border-b border-border pb-5">
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-primary">
                Step 1 of 1
              </p>
              <h2
                id="event-details-heading"
                className="mt-2 font-serif text-2xl font-medium tracking-[-0.04em] text-card-foreground sm:text-3xl"
              >
                Tell us about your event
              </h2>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                Required details help us prepare your booking request.
              </p>
            </div>

            <form noValidate onSubmit={handleSubmit} className="space-y-6">
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="event-type" className="text-sm font-semibold text-foreground">
                    Event type <span aria-hidden="true" className="text-destructive">*</span>
                  </label>
                  <select
                    id="event-type"
                    name="eventType"
                    required
                    value={eventType}
                    onChange={(event) => {
                      setEventType(event.target.value);
                      setErrors((current) => ({ ...current, eventType: "" }));
                    }}
                    aria-invalid={Boolean(errors.eventType)}
                    aria-describedby={errors.eventType ? "event-type-error" : undefined}
                    className={fieldClassName}
                  >
                    <option value="">Select an event type</option>
                    {eventTypes.map((type) => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                  <FieldError id="event-type-error">{errors.eventType}</FieldError>
                </div>

                <div>
                  <label htmlFor="event-date" className="text-sm font-semibold text-foreground">
                    Event date <span aria-hidden="true" className="text-destructive">*</span>
                  </label>
                  <div className="relative">
                    <CalendarDays
                      size={17}
                      aria-hidden="true"
                      className="pointer-events-none absolute left-4 top-[27px] -translate-y-1/2 text-muted-foreground"
                    />
                    <input
                      id="event-date"
                      name="eventDate"
                      type="date"
                      required
                      min={today}
                      value={eventDate}
                      onChange={(event) => {
                        setEventDate(event.target.value);
                        setErrors((current) => ({ ...current, eventDate: "" }));
                      }}
                      aria-invalid={Boolean(errors.eventDate)}
                      aria-describedby={errors.eventDate ? "event-date-error" : undefined}
                      className={`${fieldClassName} pl-11`}
                    />
                  </div>
                  <FieldError id="event-date-error">{errors.eventDate}</FieldError>
                  <p className="mt-2 text-xs text-muted-foreground">Today or a future date</p>
                </div>
              </div>

              <div>
                <label htmlFor="event-location" className="text-sm font-semibold text-foreground">
                  Event location <span aria-hidden="true" className="text-destructive">*</span>
                </label>
                <div className="relative">
                  <MapPin
                    size={17}
                    aria-hidden="true"
                    className="pointer-events-none absolute left-4 top-[27px] -translate-y-1/2 text-muted-foreground"
                  />
                  <input
                    id="event-location"
                    name="eventLocation"
                    type="text"
                    required
                    minLength={2}
                    maxLength={500}
                    autoComplete="street-address"
                    placeholder="Venue name, street, city"
                    value={eventLocation}
                    onChange={(event) => {
                      setEventLocation(event.target.value);
                      setErrors((current) => ({ ...current, eventLocation: "" }));
                    }}
                    aria-invalid={Boolean(errors.eventLocation)}
                    aria-describedby={errors.eventLocation ? "event-location-error" : undefined}
                    className={`${fieldClassName} pl-11`}
                  />
                </div>
                <FieldError id="event-location-error">{errors.eventLocation}</FieldError>
              </div>

              <div>
                <label htmlFor="guest-count" className="text-sm font-semibold text-foreground">
                  Guest count <span aria-hidden="true" className="text-destructive">*</span>
                </label>
                <div className="relative">
                  <UsersRound
                    size={17}
                    aria-hidden="true"
                    className="pointer-events-none absolute left-4 top-[27px] -translate-y-1/2 text-muted-foreground"
                  />
                  <input
                    id="guest-count"
                    name="guestCount"
                    type="number"
                    required
                    min={1}
                    max={MAX_GUEST_COUNT}
                    step={1}
                    inputMode="numeric"
                    value={guestCount}
                    onChange={(event) => {
                      setGuestCount(event.target.value);
                      setErrors((current) => ({ ...current, guestCount: "" }));
                    }}
                    aria-invalid={Boolean(errors.guestCount)}
                    aria-describedby={errors.guestCount ? "guest-count-error" : "guest-count-help"}
                    className={`${fieldClassName} pl-11`}
                  />
                </div>
                <FieldError id="guest-count-error">{errors.guestCount}</FieldError>
                <p id="guest-count-help" className="mt-2 text-xs text-muted-foreground">
                  Minimum {minimumGuestCount.toLocaleString("en-BD")} guests for this package
                </p>
              </div>

              <div>
                <label htmlFor="special-requirements" className="text-sm font-semibold text-foreground">
                  Special requirements <span className="font-normal text-muted-foreground">(optional)</span>
                </label>
                <textarea
                  id="special-requirements"
                  name="specialRequirements"
                  rows={4}
                  maxLength={2000}
                  placeholder="Dietary needs, accessibility details, or anything else we should know"
                  value={specialRequirements}
                  onChange={(event) => {
                    setSpecialRequirements(event.target.value);
                    setErrors((current) => ({ ...current, specialRequirements: "" }));
                  }}
                  aria-invalid={Boolean(errors.specialRequirements)}
                  aria-describedby={errors.specialRequirements ? "special-requirements-error" : undefined}
                  className={`${fieldClassName} min-h-32 resize-y py-3 leading-6`}
                />
                <FieldError id="special-requirements-error">
                  {errors.specialRequirements}
                </FieldError>
              </div>

              <div className="rounded-2xl border border-amber-800/15 bg-accent/20 p-4 sm:p-5">
                <div className="flex gap-3">
                  <ShieldCheck
                    size={19}
                    aria-hidden="true"
                    className="mt-0.5 shrink-0 text-primary"
                  />
                  <div>
                    <h3 className="text-sm font-semibold text-foreground">
                      A clear, no-pressure request
                    </h3>
                    <p className="mt-1.5 text-xs leading-5 text-muted-foreground">
                      No advance payment is required. The booking system
                      calculates the final amount; quotations are not negotiable.
                    </p>
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex min-h-13 w-full items-center justify-center gap-2 rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground shadow-[0_10px_25px_rgba(29,48,36,0.16)] transition hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-wait disabled:opacity-70 sm:w-auto sm:min-w-64"
              >
                {isSubmitting ? (
                  <>
                    <span
                      aria-hidden="true"
                      className="size-4 animate-spin rounded-full border-2 border-current border-r-transparent"
                    />
                    Sending request…
                  </>
                ) : (
                  <>
                    Submit booking request
                    <ArrowRight size={16} aria-hidden="true" />
                  </>
                )}
              </button>
            </form>
          </section>

          <aside className="space-y-5 lg:sticky lg:top-24">
            <section
              aria-labelledby="booking-summary-heading"
              className="overflow-hidden rounded-3xl border border-border/80 bg-card shadow-[0_18px_55px_rgba(29,48,36,0.09)]"
            >
              <div className="bg-primary px-6 py-6 text-primary-foreground sm:px-7">
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-primary-foreground/70">
                  Your selection
                </p>
                <h2
                  id="booking-summary-heading"
                  className="mt-2 font-serif text-2xl font-medium leading-tight tracking-[-0.04em] sm:text-3xl"
                >
                  {cateringPackage.name}
                </h2>
                <p className="mt-2 text-sm text-primary-foreground/75">
                  Thoughtfully prepared for your gathering
                </p>
              </div>

              <div className="p-6 sm:p-7">
                <div className="flex items-end justify-between gap-4 border-b border-border pb-5">
                  <div>
                    <p className="text-xs font-medium text-muted-foreground">
                      Price per person
                    </p>
                    <p className="mt-1.5 text-2xl font-semibold tracking-[-0.04em] text-foreground">
                      {Number.isFinite(pricePerPerson)
                        ? currencyFormatter.format(pricePerPerson)
                        : "Price unavailable"}
                    </p>
                  </div>
                  <span className="rounded-full bg-secondary px-3 py-1.5 text-xs font-medium text-secondary-foreground">
                    BDT
                  </span>
                </div>

                <div className="space-y-4 py-5 text-sm">
                  <p className="flex items-center gap-3 text-muted-foreground">
                    <UsersRound size={17} aria-hidden="true" className="shrink-0 text-primary" />
                    <span>
                      Minimum{" "}
                      <strong className="font-semibold text-foreground">
                        {minimumGuestCount.toLocaleString("en-BD")} guests
                      </strong>
                    </span>
                  </p>
                  <p className="flex items-center gap-3 text-muted-foreground">
                    <CalendarDays size={17} aria-hidden="true" className="shrink-0 text-primary" />
                    <span>{eventDate || "Choose your event date"}</span>
                  </p>
                  <p className="flex items-center gap-3 text-muted-foreground">
                    <MapPin size={17} aria-hidden="true" className="shrink-0 text-primary" />
                    <span className="min-w-0 break-words">
                      {eventLocation.trim() || "Add your event location"}
                    </span>
                  </p>
                  <p className="flex items-center gap-3 text-muted-foreground">
                    <Clock3 size={17} aria-hidden="true" className="shrink-0 text-primary" />
                    <span>Request reviewed by the package team</span>
                  </p>
                </div>

                <div className="rounded-2xl bg-muted/70 p-4 sm:p-5">
                  <div className="flex items-center justify-between gap-4 text-sm">
                    <span className="text-muted-foreground">
                      Estimated total
                    </span>
                    <span className="font-semibold text-foreground">
                      {estimatedTotal === null
                        ? "—"
                        : currencyFormatter.format(estimatedTotal)}
                    </span>
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-4 border-t border-border pt-3 text-xs">
                    <span className="text-muted-foreground">
                      {numericGuestCount > 0
                        ? `${numericGuestCount.toLocaleString("en-BD")} guests`
                        : "Guest count"}
                    </span>
                    <span className="text-muted-foreground">
                      {eventType || "Selected package"}
                    </span>
                  </div>
                </div>

                {numericGuestCount > 0 && numericGuestCount < minimumGuestCount && (
                  <p role="status" className="mt-3 text-xs font-medium text-destructive">
                    Add at least {minimumGuestCount.toLocaleString("en-BD")} guests to continue.
                  </p>
                )}

                <p className="mt-4 text-xs leading-5 text-muted-foreground">
                  Estimate only. The backend calculates the final booking amount
                  from the confirmed package price and guest count.
                </p>
              </div>
            </section>

            <div className="flex gap-3 rounded-2xl border border-border bg-card/70 p-4">
              <Check size={17} aria-hidden="true" className="mt-0.5 shrink-0 text-primary" />
              <p className="text-xs leading-5 text-muted-foreground">
                Your booking starts as <strong className="font-semibold text-foreground">Pending</strong>.
                No payment details are needed to send this request.
              </p>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}
