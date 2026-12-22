import { toast } from "sonner";
import { ApiError } from "@/lib/api-client";

export const bookingIssueTypes = [
  "Service Not Delivered",
  "Service Quality",
  "Incorrect Menu",
  "Payment Issue",
  "Manager Misconduct",
  "Booking Issue",
  "Other",
];

export const bookingIssueStatuses = [
  "Open",
  "Under Review",
  "Resolved",
  "Dismissed",
];

export function isBookingIssue(value) {
  return value !== null
    && typeof value === "object"
    && typeof value.id === "string"
    && typeof value.bookingId === "string"
    && typeof value.customerId === "string"
    && typeof value.managerId === "string"
    && bookingIssueTypes.includes(value.type)
    && typeof value.description === "string"
    && bookingIssueStatuses.includes(value.status)
    && (value.resolutionMessage == null || typeof value.resolutionMessage === "string")
    && Array.isArray(value.statusHistory)
    && value.statusHistory.every((entry) => (
      entry !== null
      && typeof entry === "object"
      && (entry.fromStatus === null || bookingIssueStatuses.includes(entry.fromStatus))
      && bookingIssueStatuses.includes(entry.toStatus)
      && ["customer", "admin"].includes(entry.changedByRole)
      && typeof entry.changedAt === "string"
      && (entry.resolutionMessage == null || typeof entry.resolutionMessage === "string")
    ))
    && (typeof value.createdAt === "string" || value.createdAt === null)
    && (typeof value.updatedAt === "string" || value.updatedAt === null);
}

export function isBookingIssueList(value) {
  return value !== null
    && typeof value === "object"
    && Array.isArray(value.items)
    && value.items.every(isBookingIssue)
    && isPagination(value.pagination);
}

export function isBookingIssueSummary(value) {
  return value !== null
    && typeof value === "object"
    && [
      "totalIssues",
      "openIssues",
      "underReviewIssues",
      "resolvedIssues",
      "dismissedIssues",
    ].every((key) => Number.isInteger(value[key]) && value[key] >= 0);
}

export function isBookingDetails(value) {
  return value !== null
    && typeof value === "object"
    && typeof value.id === "string"
    && typeof value.eventDate === "string"
    && typeof value.bookingStatus === "string"
    && typeof value.paymentStatus === "string"
    && (value.eventStatus === undefined || value.eventStatus === null || typeof value.eventStatus === "string")
    && (value.eventLocation === undefined || typeof value.eventLocation === "string")
    && (value.package === null
      || (typeof value.package === "object"
        && (typeof value.package.name === "string" || value.package.name === null)));
}

export function isAdminBookingDetails(value) {
  return isBookingDetails(value)
    && (value.customer === null
      || (typeof value.customer === "object"
        && (typeof value.customer.name === "string" || value.customer.name === null)
        && (value.customer.email === null || typeof value.customer.email === "string")))
    && (value.manager === null
      || (typeof value.manager === "object"
        && (typeof value.manager.name === "string" || value.manager.name === null)
        && (value.manager.email === null || typeof value.manager.email === "string")));
}

export function isPagination(value) {
  return value !== null
    && typeof value === "object"
    && Number.isInteger(value.totalCount)
    && value.totalCount >= 0
    && Number.isInteger(value.currentPage)
    && Number.isInteger(value.totalPages)
    && Number.isInteger(value.pageSize);
}

export function formatIssueDate(value, includeTime = false) {
  if (!value) return "Not recorded";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Not recorded";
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

export function redirectForIssueAuthError(error, router, returnTo) {
  if (!(error instanceof ApiError)) return false;
  if (error.status === 401) {
    toast.error("Your sign-in has expired. Please sign in again.");
    router.push(`/login?returnTo=${encodeURIComponent(returnTo)}`);
    return true;
  }
  if (error.status === 403) {
    router.replace("/unauthorized");
    return true;
  }
  return false;
}
