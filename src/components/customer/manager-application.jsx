"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Building2, CircleCheck, Clock3, LoaderCircle, RefreshCw, Send, XCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { apiRequest, ApiError } from "@/lib/api-client";

const EMPTY_DRAFT = {
  businessName: "",
  businessDescription: "",
  businessContactNumber: "",
  businessAddress: "",
};

function isApplication(value) {
  return value !== null
    && typeof value === "object"
    && typeof value.userId === "string"
    && ["pending", "approved", "rejected"].includes(value.status)
    && typeof value.businessName === "string"
    && typeof value.businessDescription === "string"
    && typeof value.businessContactNumber === "string"
    && typeof value.businessAddress === "string";
}

function ApplicationStatus({ application }) {
  const isPending = application.status === "pending";
  const isApproved = application.status === "approved";
  const Icon = isPending ? Clock3 : isApproved ? CircleCheck : XCircle;
  const label = isPending ? "Under review" : isApproved ? "Approved" : "Not approved";
  const message = isPending
    ? "Your application is in the admin review queue. We’ll update you when a decision is made."
    : isApproved
      ? "Your account is now a catering manager. Sign in again if your dashboard still shows the customer workspace."
      : "Your previous application was not approved. You can update your business details and submit again.";

  return (
    <section className="rounded-2xl border border-border/80 bg-card p-5 shadow-sm sm:p-7">
      <div className="flex items-start gap-4">
        <span className={`flex size-11 shrink-0 items-center justify-center rounded-full ${
          isApproved
            ? "bg-primary/10 text-primary"
            : isPending
              ? "bg-amber-500/10 text-amber-700 dark:text-amber-300"
              : "bg-destructive/10 text-destructive"
        }`}>
          <Icon size={20} aria-hidden="true" />
        </span>
        <div>
          <h2 className="text-lg font-semibold text-foreground">{label}</h2>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-muted-foreground">{message}</p>
          <dl className="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <dt className="text-xs font-medium text-muted-foreground">Business</dt>
              <dd className="mt-1 text-sm font-medium text-foreground">
                {application.businessName}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-muted-foreground">Contact</dt>
              <dd className="mt-1 text-sm font-medium text-foreground">
                {application.businessContactNumber}
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-xs font-medium text-muted-foreground">Address</dt>
              <dd className="mt-1 text-sm text-foreground">{application.businessAddress}</dd>
            </div>
          </dl>
          {isApproved && (
            <Button asChild className="mt-5">
              <Link href="/dashboard/manager">Open manager dashboard</Link>
            </Button>
          )}
        </div>
      </div>
    </section>
  );
}

function ApplicationForm({ initialDraft, onSubmitted }) {
  const [draft, setDraft] = useState(initialDraft);
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  function updateField(event) {
    const { name, value } = event.target;
    setDraft((current) => ({ ...current, [name]: value }));
    setFieldErrors((current) => ({ ...current, [name]: "" }));
  }

  function validate() {
    const errors = {};
    if (draft.businessName.trim().length < 2) {
      errors.businessName = "Enter a business name with at least 2 characters.";
    } else if (draft.businessName.trim().length > 120) {
      errors.businessName = "Business name must be 120 characters or fewer.";
    }
    if (draft.businessDescription.trim().length > 2000) {
      errors.businessDescription = "Description must be 2,000 characters or fewer.";
    }
    const digits = draft.businessContactNumber.replace(/\D/g, "").length;
    if (
      digits < 7
      || digits > 15
      || draft.businessContactNumber.trim().length > 32
      || !/^\+?[0-9][0-9\s().-]{5,24}$/.test(draft.businessContactNumber.trim())
    ) {
      errors.businessContactNumber = "Enter a valid contact number with 7 to 15 digits.";
    }
    if (draft.businessAddress.trim().length < 2 || draft.businessAddress.trim().length > 500) {
      errors.businessAddress = "Address must be between 2 and 500 characters.";
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function submitApplication(event) {
    event.preventDefault();
    if (submitting || !validate()) return;

    setSubmitting(true);
    try {
      const application = await apiRequest("/manager-applications", {
        method: "POST",
        authenticated: true,
        body: Object.fromEntries(
          Object.entries(draft).map(([field, value]) => [field, value.trim()]),
        ),
      });
      if (!isApplication(application)) {
        throw new ApiError("The CaterPro API returned invalid application data.");
      }
      onSubmitted(application);
      toast.success("Your manager application has been submitted.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to submit your application.");
    } finally {
      setSubmitting(false);
    }
  }

  const fieldClass = (field) => `mt-1.5 min-h-11 w-full rounded-xl border bg-background px-3 py-2.5 text-sm text-foreground outline-none transition focus:border-ring focus:ring-3 focus:ring-ring/15 ${
    fieldErrors[field] ? "border-destructive" : "border-input"
  }`;

  return (
    <form onSubmit={submitApplication} className="rounded-2xl border border-border/80 bg-card p-5 shadow-sm sm:p-7">
      <div className="mb-6">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
          Manager application
        </p>
        <h2 className="mt-2 text-xl font-semibold tracking-tight text-foreground">
          Tell us about your catering business
        </h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
          An admin will review these details. Your account role changes only after approval.
        </p>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="businessName" className="text-xs font-medium text-muted-foreground">
            Business name
          </label>
          <input
            id="businessName"
            name="businessName"
            value={draft.businessName}
            onChange={updateField}
            maxLength={120}
            required
            aria-invalid={Boolean(fieldErrors.businessName)}
            className={fieldClass("businessName")}
          />
          {fieldErrors.businessName && (
            <p role="alert" className="mt-1.5 text-xs text-destructive">{fieldErrors.businessName}</p>
          )}
        </div>
        <div>
          <label htmlFor="businessContactNumber" className="text-xs font-medium text-muted-foreground">
            Business contact number
          </label>
          <input
            id="businessContactNumber"
            name="businessContactNumber"
            type="tel"
            value={draft.businessContactNumber}
            onChange={updateField}
            maxLength={32}
            required
            aria-invalid={Boolean(fieldErrors.businessContactNumber)}
            className={fieldClass("businessContactNumber")}
          />
          {fieldErrors.businessContactNumber && (
            <p role="alert" className="mt-1.5 text-xs text-destructive">{fieldErrors.businessContactNumber}</p>
          )}
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="businessDescription" className="text-xs font-medium text-muted-foreground">
            Business description
          </label>
          <textarea
            id="businessDescription"
            name="businessDescription"
            value={draft.businessDescription}
            onChange={updateField}
            maxLength={2000}
            rows={4}
            aria-invalid={Boolean(fieldErrors.businessDescription)}
            className={`${fieldClass("businessDescription")} resize-y`}
          />
          {fieldErrors.businessDescription && (
            <p role="alert" className="mt-1.5 text-xs text-destructive">{fieldErrors.businessDescription}</p>
          )}
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="businessAddress" className="text-xs font-medium text-muted-foreground">
            Business address
          </label>
          <textarea
            id="businessAddress"
            name="businessAddress"
            value={draft.businessAddress}
            onChange={updateField}
            maxLength={500}
            rows={3}
            required
            aria-invalid={Boolean(fieldErrors.businessAddress)}
            className={`${fieldClass("businessAddress")} resize-y`}
          />
          {fieldErrors.businessAddress && (
            <p role="alert" className="mt-1.5 text-xs text-destructive">{fieldErrors.businessAddress}</p>
          )}
        </div>
      </div>

      <div className="mt-6 flex justify-end">
        <Button type="submit" disabled={submitting} className="gap-2">
          {submitting ? (
            <LoaderCircle size={16} className="animate-spin" aria-hidden="true" />
          ) : (
            <Send size={16} aria-hidden="true" />
          )}
          {submitting ? "Submitting..." : "Submit application"}
        </Button>
      </div>
    </form>
  );
}

function ApplicationSkeleton() {
  return (
    <div aria-label="Loading manager application" aria-busy="true" className="space-y-5">
      <div className="h-28 animate-pulse rounded-3xl bg-card" />
      <div className="h-96 animate-pulse rounded-3xl bg-card" />
    </div>
  );
}

export default function ManagerApplication() {
  const [retryCount, setRetryCount] = useState(0);
  const [loadState, setLoadState] = useState({ key: "", status: "loading" });
  const [application, setApplication] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    const key = String(retryCount);

    async function loadApplication() {
      try {
        const result = await apiRequest("/manager-applications/mine", {
          authenticated: true,
          signal: controller.signal,
        });
        if (result !== null && !isApplication(result)) {
          throw new ApiError("The CaterPro API returned invalid application data.");
        }
        setApplication(result);
        setLoadState({ key, status: "success" });
      } catch (error) {
        if (error?.name === "AbortError" || controller.signal.aborted) return;
        setLoadState({
          key,
          status: "error",
          message: error instanceof Error ? error.message : "Unable to load your application.",
        });
      }
    }

    void loadApplication();
    return () => controller.abort();
  }, [retryCount]);

  const currentState = loadState.key === String(retryCount)
    ? loadState
    : { status: "loading" };

  if (currentState.status === "loading") return <ApplicationSkeleton />;
  if (currentState.status === "error") {
    return (
      <section role="alert" className="flex flex-col gap-4 rounded-2xl border border-destructive/25 bg-destructive/5 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-lg font-semibold text-foreground">Application status couldn&apos;t load</h1>
          <p className="mt-1 text-sm text-muted-foreground">{currentState.message}</p>
        </div>
        <Button type="button" variant="outline" onClick={() => setRetryCount((count) => count + 1)} className="gap-2">
          <RefreshCw size={15} aria-hidden="true" />
          Retry
        </Button>
      </section>
    );
  }

  if (application?.status === "pending" || application?.status === "approved") {
    return <ApplicationStatus application={application} />;
  }

  return (
    <div className="space-y-6">
      <header className="flex items-start gap-4">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <Building2 size={22} aria-hidden="true" />
        </span>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
            Customer workspace
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Apply to become a manager
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
            Submit your catering business information for admin review.
          </p>
        </div>
      </header>
      <ApplicationForm
        key={application?.status || "new"}
        initialDraft={application ? {
          businessName: application.businessName,
          businessDescription: application.businessDescription,
          businessContactNumber: application.businessContactNumber,
          businessAddress: application.businessAddress,
        } : EMPTY_DRAFT}
        onSubmitted={setApplication}
      />
    </div>
  );
}
