export const PAYMENT_STATUSES = ["pending", "paid", "failed", "cancelled", "refunded"];
export const PAYMENT_ID_PATTERN = /^[a-f\d]{24}$/i;

const BOOKING_STATUSES = ["pending", "confirmed", "rejected", "completed", "cancelled"];
const BOOKING_PAYMENT_STATUSES = ["not_due", "due", "paid"];

function isNonNegativeNumber(value) {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

function isOptionalString(value) {
  return value === null || value === undefined || typeof value === "string";
}

function isPaymentBookingSummary(value) {
  return value !== null
    && typeof value === "object"
    && typeof value.packageName === "string"
    && typeof value.eventDate === "string"
    && isOptionalString(value.eventLocation)
    && Number.isInteger(value.guestCount)
    && isNonNegativeNumber(value.totalAmount)
    && BOOKING_STATUSES.includes(value.bookingStatus)
    && BOOKING_PAYMENT_STATUSES.includes(value.paymentStatus);
}

export function isPaymentRecord(value) {
  return value !== null
    && typeof value === "object"
    && typeof value.paymentId === "string"
    && PAYMENT_ID_PATTERN.test(value.paymentId)
    && typeof value.bookingId === "string"
    && PAYMENT_ID_PATTERN.test(value.bookingId)
    && isNonNegativeNumber(value.amount)
    && typeof value.currency === "string"
    && /^[A-Z]{3}$/.test(value.currency)
    && isOptionalString(value.paymentMethod)
    && isOptionalString(value.transactionId)
    && PAYMENT_STATUSES.includes(value.paymentStatus)
    && typeof value.paymentDate === "string"
    && isPaymentBookingSummary(value.booking);
}

export function isPaymentList(value) {
  return value !== null
    && typeof value === "object"
    && Array.isArray(value.items)
    && value.items.every(isPaymentRecord)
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
