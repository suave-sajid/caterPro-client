"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { LifeBuoy } from "lucide-react";
import { toast } from "sonner";
import { ApiError, apiRequest } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import ReportBookingIssueDialog from "@/components/booking-issues/report-booking-issue-dialog";
import {
  CancelBookingDialog,
  isCancellableCustomerBooking,
} from "./customer-bookings";
import {
  BookingActions,
  BookingDetailsError,
  BookingDetailsHeader,
  BookingDetailsNotFound,
  BookingDetailsSkeleton,
  BookingPriceBreakdown,
  BookingProgressTimeline,
  EventInformationCard,
  MenuItemsList,
  PackageDetailsCard,
  PaymentInformationCard,
} from "./booking-details-components";
import CustomerReviewForm from "./customer-review-form";

const OBJECT_ID_PATTERN = /^[a-f\d]{24}$/i;
const BOOKING_STATUSES = ["pending", "confirmed", "rejected", "completed", "cancelled"];
const PAYMENT_STATUSES = ["not_due", "due", "paid"];
const PAYMENT_ATTEMPT_STATUSES = ["pending", "paid", "failed", "cancelled", "refunded"];
const EVENT_STATUSES = ["confirmed", "preparation", "in_progress", "completed"];

function isNonNegativeNumber(value) {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

function isOptionalString(value) {
  return value === undefined || value === null || typeof value === "string";
}

function isBookingDetails(value) {
  return value !== null
    && typeof value === "object"
    && typeof value.id === "string"
    && typeof value.packageId === "string"
    && value.package !== null
    && typeof value.package === "object"
    && typeof value.package.id === "string"
    && typeof value.package.name === "string"
    && Array.isArray(value.package.images)
    && value.package.images.every((image) => typeof image === "string")
    && isOptionalString(value.package.description)
    && (value.package.pricePerPerson === null
      || value.package.pricePerPerson === undefined
      || isNonNegativeNumber(value.package.pricePerPerson))
    && (value.package.minimumGuestCount === null
      || value.package.minimumGuestCount === undefined
      || Number.isInteger(value.package.minimumGuestCount))
    && typeof value.eventDate === "string"
    && isOptionalString(value.eventLocation)
    && Number.isInteger(value.guestCount)
    && isNonNegativeNumber(value.totalPrice)
    && BOOKING_STATUSES.includes(value.bookingStatus)
    && PAYMENT_STATUSES.includes(value.paymentStatus)
    && (value.eventStatus === undefined
      || value.eventStatus === null
      || EVENT_STATUSES.includes(value.eventStatus))
    && isOptionalString(value.createdAt)
    && isOptionalString(value.updatedAt)
    && isOptionalString(value.specialRequests);
}

function isLatestPayment(value) {
  return value === null
    || (value !== null
      && typeof value === "object"
      && typeof value.paymentId === "string"
      && typeof value.bookingId === "string"
      && isNonNegativeNumber(value.amount)
      && typeof value.currency === "string"
      && isOptionalString(value.paymentMethod)
      && isOptionalString(value.transactionId)
      && PAYMENT_ATTEMPT_STATUSES.includes(value.paymentStatus)
      && isOptionalString(value.paymentDate));
}

function isBookingPaymentStatus(value, bookingId) {
  return value !== null
    && typeof value === "object"
    && value.bookingId === bookingId
    && BOOKING_STATUSES.includes(value.bookingStatus)
    && PAYMENT_STATUSES.includes(value.paymentStatus)
    && typeof value.eligibleForPayment === "boolean"
    && isLatestPayment(value.latestPayment);
}

function isPackageDetails(value) {
  return value !== null
    && typeof value === "object"
    && typeof value._id === "string"
    && typeof value.name === "string"
    && typeof value.description === "string"
    && typeof value.categoryId === "string"
    && isNonNegativeNumber(value.pricePerPerson)
    && Number.isInteger(value.minimumGuestCount)
    && Array.isArray(value.images)
    && value.images.every((image) => typeof image === "string")
    && Array.isArray(value.menuItems)
    && value.menuItems.every((item) =>
      item !== null
      && typeof item === "object"
      && typeof item.name === "string"
      && typeof item.description === "string"
      && typeof item.foodCategory === "string"
      && isOptionalString(item.image),
    );
}

function extractEventDetails(specialRequests) {
  const lines = (specialRequests || "").split(/\r?\n/);
  const eventTypeLine = lines.findIndex((line) => /^\s*Event type:\s*/i.test(line));
  const eventType = eventTypeLine < 0
    ? ""
    : lines[eventTypeLine].replace(/^\s*Event type:\s*/i, "").trim();

  return {
    eventType,
    specialInstructions: lines
      .filter((_line, index) => index !== eventTypeLine)
      .join("\n")
      .trim(),
  };
}

function canPayForBooking(booking, payment) {
  return booking.bookingStatus === "completed"
    && booking.eventStatus === "completed"
    && booking.paymentStatus !== "paid"
    && payment.bookingStatus === "completed"
    && payment.paymentStatus === "due"
    && payment.eligibleForPayment === true
    && payment.latestPayment?.paymentStatus !== "paid";
}

function canReportBookingIssue(booking) {
  return booking.bookingStatus === "confirmed"
    || booking.bookingStatus === "completed"
    || EVENT_STATUSES.includes(booking.eventStatus);
}

function getStripeCheckoutUrl(value) {
  if (typeof value !== "string") {
    throw new ApiError("The payment service returned an invalid checkout URL.");
  }
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new ApiError("The payment service returned an invalid checkout URL.");
  }
  if (url.protocol !== "https:" || url.hostname !== "checkout.stripe.com") {
    throw new ApiError("The payment service returned an unexpected checkout URL.");
  }
  return url.href;
}

export default function CustomerBookingDetails({ bookingId }) {
  const router = useRouter();
  const [loadState, setLoadState] = useState({
    bookingId,
    requestKey: 0,
    status: OBJECT_ID_PATTERN.test(bookingId) ? "loading" : "notFound",
    message: "",
  });
  const [booking, setBooking] = useState(null);
  const [payment, setPayment] = useState(null);
  const [packageState, setPackageState] = useState({
    bookingId,
    requestKey: 0,
    status: "loading",
    data: null,
    categoryName: "",
    message: "",
  });
  const [retryCount, setRetryCount] = useState(0);
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [reportIssueOpen, setReportIssueOpen] = useState(false);
  const [cancelPending, setCancelPending] = useState(false);
  const [checkoutPending, setCheckoutPending] = useState(false);

  useEffect(() => {
    if (!OBJECT_ID_PATTERN.test(bookingId)) return undefined;
    const controller = new AbortController();

    async function loadBooking() {
      try {
        const [bookingResult, paymentResult] = await Promise.all([
          apiRequest(`/customer/bookings/${encodeURIComponent(bookingId)}`, {
            authenticated: true,
            signal: controller.signal,
          }),
          apiRequest(`/customers/bookings/${encodeURIComponent(bookingId)}/payment`, {
            authenticated: true,
            signal: controller.signal,
          }),
        ]);
        if (
          !isBookingDetails(bookingResult)
          || bookingResult.id !== bookingId
          || !isBookingPaymentStatus(paymentResult, bookingId)
        ) {
          throw new ApiError("The CaterPro API returned invalid booking details.");
        }

        setBooking(bookingResult);
        setPayment(paymentResult);
        setLoadState({
          bookingId,
          requestKey: retryCount,
          status: "success",
          message: "",
        });

        const [packageResult, categoriesResult] = await Promise.allSettled([
          apiRequest(`/packages/${encodeURIComponent(bookingResult.packageId)}`, {
            signal: controller.signal,
          }),
          apiRequest("/categories", { signal: controller.signal }),
        ]);
        if (controller.signal.aborted) return;

        if (packageResult.status === "rejected") {
          const packageError = packageResult.reason;
          setPackageState({
            bookingId,
            requestKey: retryCount,
            status: "unavailable",
            data: null,
            categoryName: "",
            message: packageError instanceof ApiError && packageError.status === 404
              ? "The package is no longer publicly listed. Its category and menu are not included in this booking response."
              : packageError instanceof Error
                ? `Current package details couldn't load: ${packageError.message}`
                : "Current package details couldn't load.",
          });
          return;
        }

        if (!isPackageDetails(packageResult.value)) {
          setPackageState({
            bookingId,
            requestKey: retryCount,
            status: "unavailable",
            data: null,
            categoryName: "",
            message: "The package API returned invalid extended details.",
          });
          return;
        }

        let categoryName = "";
        let categoryMessage = "";
        if (categoriesResult.status === "fulfilled" && Array.isArray(categoriesResult.value)) {
          categoryName = categoriesResult.value.find(
            (category) => String(category._id) === packageResult.value.categoryId,
          )?.name || "";
        } else {
          const categoryError = categoriesResult.status === "rejected"
            ? categoriesResult.reason
            : null;
          categoryMessage = categoryError instanceof Error
            ? `Category information couldn't load: ${categoryError.message}`
            : "Category information is unavailable.";
        }

        setPackageState({
          bookingId,
          requestKey: retryCount,
          status: "ready",
          data: packageResult.value,
          categoryName,
          message: categoryMessage,
        });
      } catch (error) {
        if (error?.name === "AbortError" || controller.signal.aborted) return;
        if (error instanceof ApiError && error.status === 401) {
          toast.error("Your sign-in has expired. Please sign in again.");
          router.push(
            `/login?returnTo=${encodeURIComponent(`/dashboard/customer/bookings/${bookingId}`)}`,
          );
          return;
        }
        if (error instanceof ApiError && error.status === 404) {
          setLoadState({
            bookingId,
            requestKey: retryCount,
            status: "notFound",
            message: "",
          });
          return;
        }
        setLoadState({
          bookingId,
          requestKey: retryCount,
          status: "error",
          message: error instanceof Error ? error.message : "Unable to load booking details.",
        });
      }
    }

    loadBooking();
    return () => controller.abort();
  }, [bookingId, retryCount, router]);

  const canPay = Boolean(booking && payment && canPayForBooking(booking, payment));
  const canCancel = Boolean(booking && isCancellableCustomerBooking(booking));
  const eventDetails = booking ? extractEventDetails(booking.specialRequests) : null;
  const currentLoadState = loadState.bookingId === bookingId
    && loadState.requestKey === retryCount
    ? loadState
    : { status: OBJECT_ID_PATTERN.test(bookingId) ? "loading" : "notFound" };
  const currentPackageState = packageState.bookingId === bookingId
    && packageState.requestKey === retryCount
    ? packageState
    : { status: "loading", data: null, categoryName: "", message: "" };

  async function createCheckoutSession() {
    if (!booking || !payment || !canPay || checkoutPending) return;
    setCheckoutPending(true);
    try {
      const result = await apiRequest("/customers/payments/checkout", {
        method: "POST",
        authenticated: true,
        body: { bookingId: booking.id },
      });
      window.location.assign(getStripeCheckoutUrl(result?.checkoutUrl));
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        toast.error("Your sign-in has expired. Please sign in again.");
        router.push(
          `/login?returnTo=${encodeURIComponent(`/dashboard/customer/bookings/${bookingId}`)}`,
        );
        return;
      }
      toast.error(error instanceof Error ? error.message : "Unable to start secure checkout.");
    } finally {
      setCheckoutPending(false);
    }
  }

  async function cancelBooking() {
    if (!selectedBooking || cancelPending) return;
    setCancelPending(true);
    try {
      await apiRequest(
        `/customer/bookings/${encodeURIComponent(selectedBooking.id)}/cancel`,
        { method: "PATCH", authenticated: true },
      );
      setSelectedBooking(null);
      toast.success("Booking cancelled.");
      setRetryCount((count) => count + 1);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        toast.error("Your sign-in has expired. Please sign in again.");
        router.push(
          `/login?returnTo=${encodeURIComponent(`/dashboard/customer/bookings/${bookingId}`)}`,
        );
        return;
      }
      toast.error(error instanceof Error ? error.message : "Unable to cancel this booking.");
    } finally {
      setCancelPending(false);
    }
  }

  function retryLoading() {
    setRetryCount((count) => count + 1);
  }

  if (currentLoadState.status === "notFound") {
    return <BookingDetailsNotFound />;
  }

  if (currentLoadState.status === "error") {
    return <BookingDetailsError message={currentLoadState.message} onRetry={retryLoading} />;
  }

  if (currentLoadState.status === "loading" || !booking || !payment) {
    return <BookingDetailsSkeleton />;
  }

  return (
    <div className="space-y-6 sm:space-y-7">
      <BookingDetailsHeader booking={booking} />

      <BookingActions
        booking={booking}
        canPay={canPay}
        checkoutPending={checkoutPending}
        cancelPending={cancelPending}
        onPay={createCheckoutSession}
        onCancel={canCancel ? setSelectedBooking : null}
      />

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.15fr)_minmax(340px,0.85fr)]">
        <BookingProgressTimeline booking={booking} />
        <BookingPriceBreakdown booking={booking} />
      </div>

      <EventInformationCard booking={booking} eventDetails={eventDetails} />

      <div className="grid gap-5 xl:grid-cols-2">
        <PackageDetailsCard booking={booking} packageState={currentPackageState} />
        <MenuItemsList packageState={currentPackageState} />
      </div>

      <PaymentInformationCard booking={booking} payment={payment} />
      <section className="flex flex-col gap-4 rounded-2xl border border-border/80 bg-card p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <LifeBuoy size={19} aria-hidden="true" />
          </span>
          <div>
            <h2 className="font-semibold text-foreground">Need Help?</h2>
            <p className="mt-1 text-sm leading-6 text-muted-foreground">
              Let our team know if something about this booking needs attention.
            </p>
          </div>
        </div>
        {canReportBookingIssue(booking) ? (
          <Button type="button" className="w-full sm:w-auto" onClick={() => setReportIssueOpen(true)}>
            Report an issue
          </Button>
        ) : (
          <p className="text-xs text-muted-foreground sm:max-w-48 sm:text-right">
            Issue reports are available after the booking is confirmed.
          </p>
        )}
      </section>
      <CustomerReviewForm
        key={booking.id}
        bookingId={booking.id}
        bookingStatus={booking.bookingStatus}
      />

      <CancelBookingDialog
        booking={selectedBooking}
        pending={cancelPending}
        onOpenChange={(open) => {
          if (!open && !cancelPending) setSelectedBooking(null);
        }}
        onConfirm={cancelBooking}
      />
      <ReportBookingIssueDialog
        key={`${booking.id}:${reportIssueOpen}`}
        booking={booking}
        packageName={currentPackageState.data?.name}
        open={reportIssueOpen}
        onOpenChange={setReportIssueOpen}
      />
    </div>
  );
}
