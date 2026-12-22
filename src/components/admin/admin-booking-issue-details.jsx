"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Dialog } from "@base-ui/react/dialog";
import { ArrowLeft, LoaderCircle, Save, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import {
  BookingFacts,
  BookingIssueError,
  BookingIssueHistory,
  BookingIssueSkeleton,
  BookingIssueStatusBadge,
} from "@/components/booking-issues/booking-issue-components";
import {
  formatIssueDate,
  isAdminBookingDetails,
  isBookingIssue,
  redirectForIssueAuthError,
} from "@/components/booking-issues/booking-issue-utils";
import { apiRequest, ApiError } from "@/lib/api-client";

function isAdminBookingIssue(value) {
  return isBookingIssue(value)
    && typeof value.adminNotes === "string"
    && (value.resolvedBy == null || typeof value.resolvedBy === "string")
    && (value.resolvedAt == null || typeof value.resolvedAt === "string");
}

function formatCurrency(value) {
  if (typeof value !== "number" || !Number.isFinite(value)) return "Not available";
  return new Intl.NumberFormat("en-BD", {
    style: "currency",
    currency: "BDT",
    maximumFractionDigits: 2,
  }).format(value);
}

function DetailField({ label, children }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-1 break-words text-sm font-medium text-foreground">{children}</dd>
    </div>
  );
}

function ResolutionConfirmationDialog({
  status,
  pending,
  onOpenChange,
  onConfirm,
}) {
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  if (!status) return null;
  const isResolved = status === "Resolved";

  function submit(event) {
    event.preventDefault();
    if (!message.trim()) {
      setError("Enter a customer-facing resolution message.");
      return;
    }
    setError("");
    onConfirm(message.trim());
  }

  return (
    <Dialog.Root
      open={Boolean(status)}
      onOpenChange={(open) => {
        if (!pending) onOpenChange(open);
      }}
    >
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-[70] bg-foreground/40 backdrop-blur-[2px]" />
        <Dialog.Viewport className="fixed inset-0 z-[70] flex items-end justify-center overflow-y-auto sm:items-center sm:p-5">
          <Dialog.Popup className="w-full rounded-t-3xl border border-border bg-card p-5 shadow-2xl outline-none sm:max-w-lg sm:rounded-3xl sm:p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <Dialog.Title className="text-lg font-semibold text-foreground">
                  {isResolved ? "Resolve this issue?" : "Dismiss this issue?"}
                </Dialog.Title>
                <Dialog.Description className="mt-2 text-sm leading-6 text-muted-foreground">
                  Enter the message the customer will see with this status update.
                </Dialog.Description>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Close status confirmation"
                onClick={() => onOpenChange(false)}
                disabled={pending}
              >
                <X size={17} aria-hidden="true" />
              </Button>
            </div>

            <form onSubmit={submit} className="mt-5">
              <label htmlFor="issue-resolution-message" className="text-sm font-medium text-foreground">
                Resolution message <span aria-hidden="true" className="text-destructive">*</span>
              </label>
              <textarea
                id="issue-resolution-message"
                value={message}
                onChange={(event) => {
                  setMessage(event.target.value);
                  setError("");
                }}
                rows={4}
                maxLength={2000}
                required
                disabled={pending}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? "issue-resolution-error" : "issue-resolution-count"}
                className={`mt-2 min-h-28 w-full resize-y rounded-xl border bg-background px-3 py-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring/50 ${
                  error ? "border-destructive" : "border-border"
                }`}
              />
              <div className="mt-1.5 flex justify-between gap-3">
                {error ? (
                  <p id="issue-resolution-error" role="alert" className="text-xs text-destructive">{error}</p>
                ) : <span />}
                <p id="issue-resolution-count" className="text-xs text-muted-foreground">
                  {message.length}/2,000
                </p>
              </div>
              <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={pending}>
                  Cancel
                </Button>
                <Button type="submit" variant={isResolved ? "default" : "destructive"} disabled={pending}>
                  {pending ? (
                    <><LoaderCircle size={15} className="animate-spin" aria-hidden="true" /> Saving…</>
                  ) : isResolved ? "Confirm resolution" : "Confirm dismissal"}
                </Button>
              </div>
            </form>
          </Dialog.Popup>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export default function AdminBookingIssueDetails({ issueId }) {
  const router = useRouter();
  const [reloadKey, setReloadKey] = useState(0);
  const [state, setState] = useState({
    key: null,
    issue: null,
    booking: null,
    bookingError: "",
    error: "",
    notFound: false,
  });
  const [adminNotes, setAdminNotes] = useState("");
  const [notesPending, setNotesPending] = useState(false);
  const [notesError, setNotesError] = useState("");
  const [statusPending, setStatusPending] = useState("");
  const [statusError, setStatusError] = useState("");
  const [confirmationStatus, setConfirmationStatus] = useState("");
  const [resolutionStatus, setResolutionStatus] = useState("");
  const requestKey = `${issueId}:${reloadKey}`;

  useEffect(() => {
    const controller = new AbortController();

    async function loadDetails() {
      let issue;
      try {
        issue = await apiRequest(
          `/admin/booking-issues/${encodeURIComponent(issueId)}`,
          { authenticated: true, signal: controller.signal },
        );
        if (!isAdminBookingIssue(issue) || issue.id !== issueId) {
          throw new Error("The CaterPro API returned invalid booking issue details.");
        }
      } catch (error) {
        if (error?.name === "AbortError" || controller.signal.aborted) return;
        if (redirectForIssueAuthError(
          error,
          router,
          `/dashboard/admin/booking-issues/${issueId}`,
        )) return;
        setState({
          key: requestKey,
          issue: null,
          booking: null,
          bookingError: "",
          error: error instanceof Error ? error.message : "Unable to load this issue.",
          notFound: error instanceof ApiError && error.status === 404,
        });
        return;
      }

      if (controller.signal.aborted) return;
      setAdminNotes(issue.adminNotes);
      setState({
        key: requestKey,
        issue,
        booking: null,
        bookingError: "",
        error: "",
        notFound: false,
      });

      try {
        const booking = await apiRequest(
          `/bookings/admin/${encodeURIComponent(issue.bookingId)}`,
          { authenticated: true, signal: controller.signal },
        );
        if (!isAdminBookingDetails(booking) || booking.id !== issue.bookingId) {
          throw new Error("The CaterPro API returned invalid booking details.");
        }
        if (!controller.signal.aborted) {
          setState((current) => ({
            ...current,
            key: requestKey,
            booking,
            bookingError: "",
          }));
        }
      } catch (error) {
        if (error?.name === "AbortError" || controller.signal.aborted) return;
        if (redirectForIssueAuthError(
          error,
          router,
          `/dashboard/admin/booking-issues/${issueId}`,
        )) return;
        setState((current) => ({
          ...current,
          key: requestKey,
          booking: null,
          bookingError: error instanceof Error
            ? error.message
            : "Unable to load related booking details.",
        }));
      }
    }

    loadDetails();
    return () => controller.abort();
  }, [issueId, reloadKey, requestKey, router]);

  const currentState = state.key === requestKey ? state : null;
  const issue = currentState?.issue;
  const booking = currentState?.booking;

  async function updateStatus(status, resolutionMessage) {
    if (!issue || statusPending) return false;
    setStatusPending(status);
    setStatusError("");
    try {
      const body = {
        status,
        ...(resolutionMessage ? { resolutionMessage } : {}),
      };
      const updated = await apiRequest(
        `/admin/booking-issues/${encodeURIComponent(issue.id)}/status`,
        {
          method: "PATCH",
          authenticated: true,
          body,
        },
      );
      if (!isAdminBookingIssue(updated) || updated.id !== issue.id) {
        throw new Error("The CaterPro API returned invalid updated issue data.");
      }
      setState((current) => ({ ...current, issue: updated }));
      toast.success(`Issue status changed to ${status}.`);
      setConfirmationStatus("");
      setResolutionStatus("");
      return true;
    } catch (error) {
      if (redirectForIssueAuthError(
        error,
        router,
        `/dashboard/admin/booking-issues/${issueId}`,
      )) return false;
      const message = error instanceof Error ? error.message : "Unable to update issue status.";
      setStatusError(message);
      toast.error(message);
      return false;
    } finally {
      setStatusPending("");
    }
  }

  async function saveNotes(event) {
    event.preventDefault();
    if (!issue || notesPending) return;
    setNotesPending(true);
    setNotesError("");
    try {
      const updated = await apiRequest(
        `/admin/booking-issues/${encodeURIComponent(issue.id)}/notes`,
        {
          method: "PATCH",
          authenticated: true,
          body: { adminNotes },
        },
      );
      if (!isAdminBookingIssue(updated) || updated.id !== issue.id) {
        throw new Error("The CaterPro API returned invalid updated issue data.");
      }
      setState((current) => ({ ...current, issue: updated }));
      setAdminNotes(updated.adminNotes);
      toast.success("Internal notes saved.");
    } catch (error) {
      if (redirectForIssueAuthError(
        error,
        router,
        `/dashboard/admin/booking-issues/${issueId}`,
      )) return;
      setNotesError(error instanceof Error ? error.message : "Unable to save internal notes.");
    } finally {
      setNotesPending(false);
    }
  }

  if (!currentState) {
    return (
      <div className="space-y-6">
        <header>
          <Link href="/dashboard/admin/booking-issues" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary">
            <ArrowLeft size={16} aria-hidden="true" /> Back to booking issues
          </Link>
        </header>
        <BookingIssueSkeleton rows={4} />
      </div>
    );
  }

  if (currentState.error) {
    return (
      <div className="space-y-6">
        <Link href="/dashboard/admin/booking-issues" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary">
          <ArrowLeft size={16} aria-hidden="true" /> Back to booking issues
        </Link>
        <BookingIssueError
          message={currentState.notFound ? "This booking issue could not be found." : currentState.error}
          onRetry={() => setReloadKey((value) => value + 1)}
        />
      </div>
    );
  }

  if (!issue) return <BookingIssueSkeleton rows={4} />;

  const statusOptions = [
    { status: "Open", label: "Reopen as Open", tone: "outline" },
    { status: "Under Review", label: "Mark as Under Review", tone: "outline" },
    { status: "Resolved", label: "Resolve Issue", tone: "default" },
    { status: "Dismissed", label: "Dismiss Issue", tone: "destructive" },
  ].filter(({ status }) => status !== issue.status);

  return (
    <div className="space-y-7">
      <header>
        <nav aria-label="Breadcrumb" className="mb-3 text-xs text-muted-foreground">
          <ol className="flex items-center gap-2">
            <li><Link href="/dashboard/admin" className="transition-colors hover:text-primary">Admin</Link></li>
            <li aria-hidden="true">/</li>
            <li><Link href="/dashboard/admin/booking-issues" className="transition-colors hover:text-primary">Booking issues</Link></li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="max-w-36 truncate font-medium text-foreground">{issue.id}</li>
          </ol>
        </nav>
        <Link href="/dashboard/admin/booking-issues" className="mb-4 inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-primary">
          <ArrowLeft size={16} aria-hidden="true" /> Back to booking issues
        </Link>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Booking issue</p>
            <h1 className="mt-2 break-all font-mono text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
              {issue.id}
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Reported {formatIssueDate(issue.createdAt, true)}
            </p>
          </div>
          <BookingIssueStatusBadge status={issue.status} />
        </div>
      </header>

      <section className="rounded-3xl border border-border/80 bg-card p-5 shadow-sm sm:p-6">
        <h2 className="text-base font-semibold text-foreground">Issue information</h2>
        <dl className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <DetailField label="Issue type">{issue.type}</DetailField>
          <DetailField label="Issue status"><BookingIssueStatusBadge status={issue.status} /></DetailField>
          <DetailField label="Booking reference">
            <span className="font-mono text-xs">{issue.bookingId}</span>
          </DetailField>
          <DetailField label="Customer account">
            <span className="font-mono text-xs">{issue.customerId}</span>
          </DetailField>
          <DetailField label="Manager account">
            <span className="font-mono text-xs">{issue.managerId}</span>
          </DetailField>
          <DetailField label="Last updated">{formatIssueDate(issue.updatedAt, true)}</DetailField>
        </dl>
      </section>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.1fr)_minmax(340px,0.9fr)]">
        <div className="space-y-5">
          <section className="rounded-3xl border border-border/80 bg-card p-5 shadow-sm sm:p-6">
            <h2 className="text-base font-semibold text-foreground">Complaint description</h2>
            <p className="mt-4 whitespace-pre-wrap rounded-xl border border-border/70 bg-background/70 p-4 text-sm leading-6 text-muted-foreground">
              {issue.description}
            </p>
            {issue.resolutionMessage && (
              <div className="mt-4 rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4">
                <h3 className="text-sm font-semibold text-foreground">Customer-facing resolution</h3>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-muted-foreground">
                  {issue.resolutionMessage}
                </p>
              </div>
            )}
          </section>

          <section className="rounded-3xl border border-border/80 bg-card p-5 shadow-sm sm:p-6">
            <h2 className="text-base font-semibold text-foreground">Booking details</h2>
            {currentState.bookingError ? (
              <div role="alert" className="mt-4 rounded-xl bg-destructive/5 p-4 text-sm text-destructive">
                <p>Related booking details could not be loaded: {currentState.bookingError}</p>
                <Button
                  type="button"
                  variant="outline"
                  className="mt-3"
                  onClick={() => setReloadKey((value) => value + 1)}
                >
                  Retry
                </Button>
              </div>
            ) : !booking ? (
              <div className="mt-4"><BookingIssueSkeleton rows={2} /></div>
            ) : (
              <>
                <div className="mt-4">
                  <BookingFacts booking={booking} bookingId={issue.bookingId} />
                </div>
                <dl className="mt-4 grid gap-4 rounded-xl border border-border/70 p-4 sm:grid-cols-2">
                  <DetailField label="Booking status">
                    <span className="capitalize">{booking.bookingStatus.replaceAll("_", " ")}</span>
                  </DetailField>
                  <DetailField label="Payment status">
                    <span className="capitalize">{booking.paymentStatus.replaceAll("_", " ")}</span>
                  </DetailField>
                  <DetailField label="Booking amount">{formatCurrency(booking.totalPrice)}</DetailField>
                  <DetailField label="Guest count">
                    {Number.isInteger(booking.guestCount) ? booking.guestCount : "Not available"}
                  </DetailField>
                </dl>
              </>
            )}
          </section>

          <section className="rounded-3xl border border-border/80 bg-card p-5 shadow-sm sm:p-6">
            <h2 className="text-base font-semibold text-foreground">Customer and catering details</h2>
            {booking ? (
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <section className="rounded-xl border border-border/70 bg-background/60 p-4">
                  <h3 className="text-sm font-semibold text-foreground">Customer</h3>
                  <p className="mt-3 text-sm font-medium text-foreground">
                    {booking.customer?.name || "Customer unavailable"}
                  </p>
                  <p className="mt-1 break-all text-xs text-muted-foreground">
                    {booking.customer?.email || issue.customerId}
                  </p>
                </section>
                <section className="rounded-xl border border-border/70 bg-background/60 p-4">
                  <h3 className="text-sm font-semibold text-foreground">Catering manager</h3>
                  <p className="mt-3 text-sm font-medium text-foreground">
                    {booking.manager?.name || "Manager unavailable"}
                  </p>
                  <p className="mt-1 break-all text-xs text-muted-foreground">
                    {booking.manager?.email || issue.managerId}
                  </p>
                  <p className="mt-3 border-t border-border/70 pt-3 text-xs text-muted-foreground">
                    Booked package: {booking.package?.name || "Package details unavailable"}
                  </p>
                </section>
              </div>
            ) : (
              <p className="mt-3 text-sm text-muted-foreground">
                Customer and manager names are unavailable until booking details load.
              </p>
            )}
          </section>
        </div>

        <aside className="space-y-5">
          <section className="rounded-3xl border border-border/80 bg-card p-5 shadow-sm sm:p-6">
            <h2 className="text-base font-semibold text-foreground">Admin actions</h2>
            <p className="mt-1 text-sm leading-6 text-muted-foreground">
              Status changes are recorded in the issue history. Customers receive the resolution message for closed issues.
            </p>
            <div className="mt-4 grid gap-2">
              {statusOptions.map(({ status, label, tone }) => (
                <Button
                  key={status}
                  type="button"
                  variant={tone}
                  className="w-full"
                  disabled={Boolean(statusPending)}
                  onClick={() => {
                    setStatusError("");
                    if (status === "Resolved" || status === "Dismissed") {
                      setResolutionStatus(status);
                    } else {
                      setConfirmationStatus(status);
                    }
                  }}
                >
                  {statusPending === status ? (
                    <><LoaderCircle size={15} className="animate-spin" aria-hidden="true" /> Updating…</>
                  ) : label}
                </Button>
              ))}
            </div>
            {statusError && (
              <p role="alert" className="mt-3 rounded-xl bg-destructive/5 p-3 text-sm text-destructive">
                {statusError}
              </p>
            )}
          </section>

          <section className="rounded-3xl border border-border/80 bg-card p-5 shadow-sm sm:p-6">
            <h2 className="text-base font-semibold text-foreground">Internal admin notes</h2>
            <p className="mt-1 text-sm leading-6 text-muted-foreground">
              These notes are visible only to administrators, never to the customer.
            </p>
            <form onSubmit={saveNotes} className="mt-4">
              <label htmlFor="booking-issue-admin-notes" className="sr-only">
                Internal admin notes
              </label>
              <textarea
                id="booking-issue-admin-notes"
                value={adminNotes}
                onChange={(event) => setAdminNotes(event.target.value)}
                rows={6}
                maxLength={5000}
                disabled={notesPending}
                aria-describedby="booking-issue-notes-count"
                className="min-h-36 w-full resize-y rounded-xl border border-border bg-background px-3 py-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
              />
              <div className="mt-1.5 flex justify-end">
                <p id="booking-issue-notes-count" className="text-xs text-muted-foreground">
                  {adminNotes.length}/5,000
                </p>
              </div>
              {notesError && (
                <p role="alert" className="mt-2 rounded-xl bg-destructive/5 p-3 text-sm text-destructive">
                  {notesError}
                </p>
              )}
              <Button type="submit" className="mt-3 w-full" disabled={notesPending}>
                {notesPending ? (
                  <><LoaderCircle size={15} className="animate-spin" aria-hidden="true" /> Saving…</>
                ) : (
                  <><Save size={15} aria-hidden="true" /> {issue.adminNotes ? "Save internal notes" : "Add internal notes"}</>
                )}
              </Button>
            </form>
          </section>

          <section className="rounded-3xl border border-border/80 bg-card p-5 shadow-sm sm:p-6">
            <h2 className="mb-4 text-base font-semibold text-foreground">Status history</h2>
            <BookingIssueHistory history={issue.statusHistory} internal />
          </section>
        </aside>
      </div>

      <ConfirmDialog
        open={Boolean(confirmationStatus)}
        title={confirmationStatus === "Open" ? "Reopen this issue?" : "Move this issue under review?"}
        description={confirmationStatus === "Open"
          ? "This issue will return to Open and be eligible for active issue handling."
          : "This will mark the issue as under review and notify the customer."}
        confirmLabel={confirmationStatus === "Open" ? "Reopen issue" : "Mark under review"}
        pendingLabel="Updating…"
        pending={statusPending === confirmationStatus}
        onOpenChange={(open) => {
          if (!open && !statusPending) setConfirmationStatus("");
        }}
        onConfirm={() => updateStatus(confirmationStatus)}
      />
      <ResolutionConfirmationDialog
        key={resolutionStatus}
        status={resolutionStatus}
        pending={statusPending === resolutionStatus}
        onOpenChange={(open) => {
          if (!open && !statusPending) setResolutionStatus("");
        }}
        onConfirm={(message) => updateStatus(resolutionStatus, message)}
      />
    </div>
  );
}
