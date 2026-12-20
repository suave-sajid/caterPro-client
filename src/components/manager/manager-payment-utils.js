export const MANAGER_PAYMENT_STATUSES = [
  "pending",
  "paid",
  "failed",
  "cancelled",
  "refunded",
];

const BOOKING_STATUSES = ["pending", "confirmed", "rejected", "completed", "cancelled"];
const BOOKING_PAYMENT_STATUSES = ["not_due", "due", "paid"];
const PAYMENT_ID_PATTERN = /^[a-f\d]{24}$/i;
const MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

function isNonNegativeNumber(value) {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

function isDateString(value) {
  return typeof value === "string" && Number.isFinite(Date.parse(value));
}

function isOptionalString(value) {
  return value === null || typeof value === "string";
}

function isPagination(value) {
  return value !== null
    && typeof value === "object"
    && Number.isInteger(value.totalCount)
    && value.totalCount >= 0
    && Number.isInteger(value.currentPage)
    && value.currentPage >= 1
    && Number.isInteger(value.totalPages)
    && value.totalPages >= 0
    && Number.isInteger(value.pageSize)
    && value.pageSize >= 1;
}

function isPaymentListItem(value) {
  return value !== null
    && typeof value === "object"
    && typeof value.paymentId === "string"
    && PAYMENT_ID_PATTERN.test(value.paymentId)
    && typeof value.bookingId === "string"
    && PAYMENT_ID_PATTERN.test(value.bookingId)
    && typeof value.customerName === "string"
    && isNonNegativeNumber(value.amount)
    && typeof value.currency === "string"
    && /^[A-Z]{3}$/.test(value.currency)
    && isOptionalString(value.paymentMethod)
    && isOptionalString(value.transactionId)
    && MANAGER_PAYMENT_STATUSES.includes(value.paymentStatus)
    && isDateString(value.paymentDate);
}

function isPendingPaymentItem(value) {
  return value !== null
    && typeof value === "object"
    && typeof value.bookingId === "string"
    && PAYMENT_ID_PATTERN.test(value.bookingId)
    && typeof value.customerName === "string"
    && typeof value.eventName === "string"
    && isDateString(value.eventDate)
    && isNonNegativeNumber(value.totalAmount)
    && value.currency === "BDT"
    && value.paymentStatus === "due";
}

export function isManagerPaymentSummary(value) {
  return value !== null
    && typeof value === "object"
    && isNonNegativeNumber(value.totalReceivedRevenue)
    && Number.isInteger(value.totalSuccessfulPayments)
    && value.totalSuccessfulPayments >= 0
    && Number.isInteger(value.totalPendingPayments)
    && value.totalPendingPayments >= 0
    && isNonNegativeNumber(value.totalOutstandingAmount)
    && value.currency === "BDT"
    && Array.isArray(value.monthlyRevenue)
    && value.monthlyRevenue.length === 12
    && value.monthlyRevenue.every((item) => item !== null
      && typeof item === "object"
      && MONTH_PATTERN.test(item.month)
      && isNonNegativeNumber(item.revenue));
}

export function isManagerPaymentList(value) {
  return value !== null
    && typeof value === "object"
    && Array.isArray(value.items)
    && value.items.every(isPaymentListItem)
    && isPagination(value.pagination);
}

export function isManagerPendingPaymentList(value) {
  return value !== null
    && typeof value === "object"
    && Array.isArray(value.items)
    && value.items.every(isPendingPaymentItem)
    && isPagination(value.pagination);
}

export function isManagerPaymentDetails(value) {
  return isPaymentListItem(value)
    && value.customer !== null
    && typeof value.customer === "object"
    && typeof value.customer.name === "string"
    && value.booking !== null
    && typeof value.booking === "object"
    && value.booking.bookingId === value.bookingId
    && typeof value.booking.eventName === "string"
    && isDateString(value.booking.eventDate)
    && typeof value.booking.eventLocation === "string"
    && Number.isInteger(value.booking.guestCount)
    && isNonNegativeNumber(value.booking.totalAmount)
    && BOOKING_STATUSES.includes(value.booking.bookingStatus)
    && BOOKING_PAYMENT_STATUSES.includes(value.booking.paymentStatus);
}

const bdtFormatter = new Intl.NumberFormat("en-BD", {
  style: "currency",
  currency: "BDT",
  maximumFractionDigits: 2,
});

const dateFormatter = new Intl.DateTimeFormat("en-BD", {
  dateStyle: "medium",
  timeZone: "UTC",
});

const dateTimeFormatter = new Intl.DateTimeFormat("en-BD", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "UTC",
});

export function formatBdtAmount(value) {
  return isNonNegativeNumber(value) ? bdtFormatter.format(value) : "Not available";
}

export function formatManagerPaymentDate(value, { includeTime = true } = {}) {
  if (!isDateString(value)) return "Not recorded";
  const date = new Date(value);
  return (includeTime ? dateTimeFormatter : dateFormatter).format(date);
}

export function formatManagerPaymentStatus(value) {
  if (!MANAGER_PAYMENT_STATUSES.includes(value)) return "Unknown";
  return value.charAt(0).toUpperCase() + value.slice(1);
}
