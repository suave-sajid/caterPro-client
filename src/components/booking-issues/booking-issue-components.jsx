import { Dialog } from "@base-ui/react/dialog";
import { Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatIssueDate } from "./booking-issue-utils";

const statusTone = {
  Open: "border-amber-500/20 bg-amber-500/15 text-amber-900 dark:text-amber-200",
  "Under Review": "border-sky-500/20 bg-sky-500/10 text-sky-800 dark:text-sky-200",
  Resolved: "border-emerald-500/20 bg-emerald-500/15 text-emerald-800 dark:text-emerald-200",
  Dismissed: "border-border bg-muted text-muted-foreground",
};

export function BookingIssueStatusBadge({ status }) {
  return (
    <span className={`inline-flex min-h-7 items-center rounded-full border px-2.5 text-xs font-semibold ${statusTone[status] || statusTone.Dismissed}`}>
      {status}
    </span>
  );
}

export function BookingIssueSkeleton({ rows = 4 }) {
  return (
    <div role="status" aria-label="Loading booking issues" className="space-y-3">
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="h-20 animate-pulse rounded-2xl border border-border/70 bg-muted/50" />
      ))}
    </div>
  );
}

export function BookingIssueError({ message, onRetry }) {
  return (
    <div role="alert" className="rounded-2xl border border-destructive/20 bg-destructive/5 p-5 text-sm text-destructive">
      <p>{message}</p>
      <Button type="button" variant="outline" className="mt-4" onClick={onRetry}>
        Retry
      </Button>
    </div>
  );
}

export function BookingIssuePagination({ pagination, onPageChange, disabled = false }) {
  if (!pagination || pagination.totalPages <= 1) return null;
  return (
    <nav aria-label="Booking issue pages" className="flex items-center justify-between gap-3 border-t border-border/70 px-4 py-3 sm:px-5">
      <p className="text-xs text-muted-foreground">
        Page {pagination.currentPage} of {pagination.totalPages}
        <span className="hidden sm:inline"> · {pagination.totalCount} issues</span>
      </p>
      <div className="flex gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onPageChange(pagination.currentPage - 1)}
          disabled={disabled || pagination.currentPage <= 1}
        >
          Previous
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onPageChange(pagination.currentPage + 1)}
          disabled={disabled || pagination.currentPage >= pagination.totalPages}
        >
          Next
        </Button>
      </div>
    </nav>
  );
}

export function BookingIssueHistory({ history = [], internal = false }) {
  if (history.length === 0) {
    return <p className="text-sm text-muted-foreground">No status changes recorded.</p>;
  }

  return (
    <ol className="space-y-4">
      {history.map((entry, index) => (
        <li key={`${entry.toStatus}-${entry.changedAt}-${index}`} className="relative pl-7">
          <span className="absolute left-0 top-0.5 flex size-5 items-center justify-center rounded-full bg-primary/10 text-primary">
            <Check size={12} aria-hidden="true" />
          </span>
          {index < history.length - 1 && (
            <span aria-hidden="true" className="absolute bottom-[-1rem] left-[9px] top-6 w-px bg-border" />
          )}
          <p className="text-sm font-medium text-foreground">
            {entry.fromStatus ? `${entry.fromStatus} → ${entry.toStatus}` : entry.toStatus}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {internal ? `${entry.changedByRole === "admin" ? "Administrator" : "Customer"} · ` : ""}
            {formatIssueDate(entry.changedAt, true)}
          </p>
          {entry.resolutionMessage && (
            <p className="mt-2 whitespace-pre-wrap rounded-lg bg-muted/50 p-3 text-sm leading-6 text-muted-foreground">
              {entry.resolutionMessage}
            </p>
          )}
        </li>
      ))}
    </ol>
  );
}

function BookingFacts({ booking, bookingId }) {
  return (
    <dl className="grid gap-3 rounded-xl border border-border/70 bg-background/70 p-4 text-sm sm:grid-cols-2">
      <div>
        <dt className="text-xs text-muted-foreground">Booking reference</dt>
        <dd className="mt-1 break-all font-mono text-xs font-medium text-foreground">{bookingId}</dd>
      </div>
      <div>
        <dt className="text-xs text-muted-foreground">Catering package</dt>
        <dd className="mt-1 font-medium text-foreground">{booking?.package?.name || "Package details unavailable"}</dd>
      </div>
      <div>
        <dt className="text-xs text-muted-foreground">Event date</dt>
        <dd className="mt-1 font-medium text-foreground">{formatIssueDate(booking?.eventDate)}</dd>
      </div>
      <div>
        <dt className="text-xs text-muted-foreground">Event location</dt>
        <dd className="mt-1 font-medium text-foreground">{booking?.eventLocation || "Not provided"}</dd>
      </div>
      {booking?.bookingStatus && (
        <div>
          <dt className="text-xs text-muted-foreground">Booking status</dt>
          <dd className="mt-1 font-medium capitalize text-foreground">{booking.bookingStatus.replaceAll("_", " ")}</dd>
        </div>
      )}
    </dl>
  );
}

export function CustomerBookingIssueDetailsDialog({ issue, booking, onOpenChange }) {
  return (
    <Dialog.Root open={Boolean(issue)} onOpenChange={onOpenChange}>
      {issue && (
        <Dialog.Portal>
          <Dialog.Backdrop className="fixed inset-0 z-[60] bg-foreground/40 backdrop-blur-[2px]" />
          <Dialog.Viewport className="fixed inset-0 z-[60] flex items-end justify-center overflow-y-auto sm:items-center sm:p-5">
            <Dialog.Popup className="max-h-[94vh] w-full overflow-y-auto rounded-t-3xl border border-border bg-card p-5 shadow-2xl outline-none sm:max-w-2xl sm:rounded-3xl sm:p-6">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-wide text-primary">Issue details</p>
                  <Dialog.Title className="mt-1 break-all font-mono text-sm text-foreground">
                    {issue.id}
                  </Dialog.Title>
                  <Dialog.Description className="sr-only">
                    Complaint, booking information, current status, and public status history.
                  </Dialog.Description>
                </div>
                <Dialog.Close
                  render={<Button type="button" variant="ghost" size="icon" aria-label="Close issue details" />}
                >
                  <X size={17} aria-hidden="true" />
                </Dialog.Close>
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-2">
                <BookingIssueStatusBadge status={issue.status} />
                <span className="text-xs text-muted-foreground">
                  Reported {formatIssueDate(issue.createdAt, true)}
                </span>
              </div>

              <section className="mt-5">
                <h3 className="text-sm font-semibold text-foreground">Original complaint</h3>
                <p className="mt-2 whitespace-pre-wrap rounded-xl border border-border/70 bg-background/70 p-4 text-sm leading-6 text-muted-foreground">
                  {issue.description}
                </p>
              </section>

              <section className="mt-5">
                <h3 className="mb-3 text-sm font-semibold text-foreground">Booking information</h3>
                <BookingFacts booking={booking} bookingId={issue.bookingId} />
              </section>

              <section className="mt-5">
                <h3 className="mb-3 text-sm font-semibold text-foreground">Status history</h3>
                <BookingIssueHistory history={issue.statusHistory} />
              </section>

              {issue.resolutionMessage && (
                <section className="mt-5 rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4">
                  <h3 className="text-sm font-semibold text-foreground">Resolution message</h3>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-muted-foreground">
                    {issue.resolutionMessage}
                  </p>
                </section>
              )}
            </Dialog.Popup>
          </Dialog.Viewport>
        </Dialog.Portal>
      )}
    </Dialog.Root>
  );
}

export { BookingFacts };
