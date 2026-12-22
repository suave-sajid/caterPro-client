"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Dialog } from "@base-ui/react/dialog";
import { LoaderCircle, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { apiRequest } from "@/lib/api-client";
import {
  bookingIssueTypes,
  formatIssueDate,
  isBookingIssue,
  redirectForIssueAuthError,
} from "./booking-issue-utils";

function formFieldClass(invalid) {
  return `mt-2 min-h-11 w-full rounded-xl border bg-background px-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring/50 ${
    invalid ? "border-destructive" : "border-border"
  }`;
}

export default function ReportBookingIssueDialog({
  booking,
  packageName,
  open,
  onOpenChange,
}) {
  const router = useRouter();
  const [type, setType] = useState("");
  const [description, setDescription] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [requestError, setRequestError] = useState("");
  const [pending, setPending] = useState(false);

  function validate() {
    const errors = {};
    if (!bookingIssueTypes.includes(type)) errors.type = "Choose an issue type.";
    if (!description.trim()) errors.description = "Describe what happened.";
    else if (description.trim().length > 5000) {
      errors.description = "The description must be 5,000 characters or fewer.";
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function submitReport(event) {
    event.preventDefault();
    setRequestError("");
    if (pending || !validate()) return;

    setPending(true);
    try {
      const issue = await apiRequest("/customer/booking-issues", {
        method: "POST",
        authenticated: true,
        body: {
          bookingId: booking.id,
          type,
          description: description.trim(),
        },
      });
      if (!isBookingIssue(issue) || issue.bookingId !== booking.id) {
        throw new Error("The CaterPro API returned invalid booking issue data.");
      }
      toast.success("Your issue has been submitted.");
      onOpenChange(false);
    } catch (error) {
      if (redirectForIssueAuthError(
        error,
        router,
        `/dashboard/customer/bookings/${booking.id}`,
      )) return;
      setRequestError(
        error instanceof Error ? error.message : "Unable to submit your issue.",
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(nextOpen) => {
        if (!pending) onOpenChange(nextOpen);
      }}
    >
      {open && (
        <Dialog.Portal>
          <Dialog.Backdrop className="fixed inset-0 z-[60] bg-foreground/40 backdrop-blur-[2px]" />
          <Dialog.Viewport className="fixed inset-0 z-[60] flex items-end justify-center overflow-y-auto sm:items-center sm:p-5">
            <Dialog.Popup className="max-h-[94vh] w-full overflow-y-auto rounded-t-3xl border border-border bg-card p-5 shadow-2xl outline-none sm:max-w-xl sm:rounded-3xl sm:p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <Dialog.Title className="text-lg font-semibold text-foreground">
                    Report a booking issue
                  </Dialog.Title>
                  <Dialog.Description className="mt-1 text-sm leading-6 text-muted-foreground">
                    Tell us what happened. Our team will review your report.
                  </Dialog.Description>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Close report issue dialog"
                  onClick={() => onOpenChange(false)}
                  disabled={pending}
                >
                  <X size={17} aria-hidden="true" />
                </Button>
              </div>

              <form className="mt-5 space-y-4" onSubmit={submitReport} noValidate>
                <fieldset className="rounded-xl border border-border/70 bg-background/70 p-4">
                  <legend className="px-1 text-xs font-semibold text-muted-foreground">
                    Booking information
                  </legend>
                  <dl className="grid gap-3 text-sm sm:grid-cols-2">
                    <div className="min-w-0">
                      <dt className="text-xs text-muted-foreground">Reference</dt>
                      <dd className="mt-1 break-all font-mono text-xs text-foreground">{booking.id}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-muted-foreground">Package</dt>
                      <dd className="mt-1 font-medium text-foreground">
                        {packageName || booking.package?.name || "Package details unavailable"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-muted-foreground">Event date</dt>
                      <dd className="mt-1 font-medium text-foreground">
                        {formatIssueDate(booking.eventDate)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-muted-foreground">Booking status</dt>
                      <dd className="mt-1 font-medium capitalize text-foreground">
                        {(booking.eventStatus || booking.bookingStatus).replaceAll("_", " ")}
                      </dd>
                    </div>
                  </dl>
                </fieldset>

                <div>
                  <label htmlFor="booking-issue-type" className="text-sm font-medium text-foreground">
                    Issue type <span aria-hidden="true" className="text-destructive">*</span>
                  </label>
                  <select
                    id="booking-issue-type"
                    value={type}
                    onChange={(event) => {
                      setType(event.target.value);
                      setFieldErrors((errors) => ({ ...errors, type: "" }));
                    }}
                    disabled={pending}
                    required
                    aria-invalid={Boolean(fieldErrors.type)}
                    aria-describedby={fieldErrors.type ? "booking-issue-type-error" : undefined}
                    className={formFieldClass(Boolean(fieldErrors.type))}
                  >
                    <option value="">Select an issue type</option>
                    {bookingIssueTypes.map((issueType) => (
                      <option key={issueType} value={issueType}>{issueType}</option>
                    ))}
                  </select>
                  {fieldErrors.type && (
                    <p id="booking-issue-type-error" role="alert" className="mt-1.5 text-xs text-destructive">
                      {fieldErrors.type}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="booking-issue-description" className="text-sm font-medium text-foreground">
                    Describe the issue <span aria-hidden="true" className="text-destructive">*</span>
                  </label>
                  <textarea
                    id="booking-issue-description"
                    value={description}
                    onChange={(event) => {
                      setDescription(event.target.value);
                      setFieldErrors((errors) => ({ ...errors, description: "" }));
                    }}
                    disabled={pending}
                    required
                    maxLength={5000}
                    rows={5}
                    aria-invalid={Boolean(fieldErrors.description)}
                    aria-describedby={fieldErrors.description
                      ? "booking-issue-description-error"
                      : "booking-issue-description-count"}
                    className={`${formFieldClass(Boolean(fieldErrors.description))} min-h-32 resize-y py-3`}
                  />
                  <div className="mt-1.5 flex justify-between gap-3">
                    {fieldErrors.description ? (
                      <p id="booking-issue-description-error" role="alert" className="text-xs text-destructive">
                        {fieldErrors.description}
                      </p>
                    ) : <span />}
                    <p id="booking-issue-description-count" className="text-xs text-muted-foreground">
                      {description.length}/5,000
                    </p>
                  </div>
                </div>

                {requestError && (
                  <p role="alert" className="rounded-xl bg-destructive/5 p-3 text-sm text-destructive">
                    {requestError}
                  </p>
                )}

                <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => onOpenChange(false)}
                    disabled={pending}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={pending}>
                    {pending ? (
                      <>
                        <LoaderCircle size={15} className="animate-spin" aria-hidden="true" />
                        Submitting…
                      </>
                    ) : "Submit report"}
                  </Button>
                </div>
              </form>
            </Dialog.Popup>
          </Dialog.Viewport>
        </Dialog.Portal>
      )}
    </Dialog.Root>
  );
}
