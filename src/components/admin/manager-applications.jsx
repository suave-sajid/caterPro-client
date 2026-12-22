"use client";

import { useEffect, useState } from "react";
import { Building2, Check, ChevronLeft, ChevronRight, RefreshCw, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import { ApiError, apiRequest } from "@/lib/api-client";

const PAGE_SIZE = 10;

function isApplication(value) {
  return value !== null
    && typeof value === "object"
    && typeof value.userId === "string"
    && (value.name === null || typeof value.name === "string")
    && (value.email === null || typeof value.email === "string")
    && value.status === "pending"
    && typeof value.businessName === "string"
    && typeof value.businessDescription === "string"
    && typeof value.businessContactNumber === "string"
    && typeof value.businessAddress === "string"
    && (value.submittedAt === null || typeof value.submittedAt === "string");
}

function isApplicationPage(value) {
  return value !== null
    && typeof value === "object"
    && Array.isArray(value.items)
    && value.items.every(isApplication)
    && value.pagination !== null
    && typeof value.pagination === "object"
    && Number.isInteger(value.pagination.totalCount)
    && Number.isInteger(value.pagination.currentPage)
    && Number.isInteger(value.pagination.totalPages)
    && Number.isInteger(value.pagination.pageSize);
}

function formatDate(value) {
  if (!value) return "Date not available";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Date not available"
    : new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(date);
}

export default function ManagerApplications({ onApproved }) {
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);
  const [resultState, setResultState] = useState({ key: "", status: "loading" });
  const [decision, setDecision] = useState(null);
  const [pendingUserId, setPendingUserId] = useState("");
  const requestKey = `${page}:${reloadKey}`;

  useEffect(() => {
    const controller = new AbortController();
    const query = new URLSearchParams({
      page: String(page),
      limit: String(PAGE_SIZE),
    });

    apiRequest(`/manager-applications/admin?${query}`, {
      authenticated: true,
      signal: controller.signal,
    })
      .then((result) => {
        if (!isApplicationPage(result)) {
          throw new ApiError("The CaterPro API returned invalid application data.");
        }
        setResultState({ key: requestKey, status: "success", result });
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        setResultState({
          key: requestKey,
          status: "error",
          message: error instanceof Error ? error.message : "Unable to load applications.",
        });
      });

    return () => controller.abort();
  }, [page, reloadKey, requestKey]);

  async function reviewApplication() {
    if (!decision || pendingUserId) return;
    const { application, outcome } = decision;
    setPendingUserId(application.userId);
    try {
      const updated = await apiRequest(
        `/manager-applications/admin/${encodeURIComponent(application.userId)}`,
        {
          method: "PATCH",
          authenticated: true,
          body: { decision: outcome },
        },
      );
      if (!updated || updated.userId !== application.userId || updated.status !== outcome) {
        throw new ApiError("The CaterPro API returned invalid review data.");
      }
      setDecision(null);
      setReloadKey((value) => value + 1);
      if (outcome === "approved") onApproved?.();
      toast.success(
        outcome === "approved"
          ? `${application.businessName} was approved as a manager.`
          : `${application.businessName} application was rejected.`,
      );
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to review this application.");
    } finally {
      setPendingUserId("");
    }
  }

  const state = resultState.key === requestKey
    ? resultState
    : { status: "loading" };
  const result = state.status === "success" ? state.result : null;

  return (
    <section className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-sm">
      <header className="flex flex-col gap-3 border-b border-border/70 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Building2 size={19} aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-base font-semibold text-foreground">Manager applications</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Review business details before granting manager access.
            </p>
          </div>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setReloadKey((value) => value + 1)}
          disabled={state.status === "loading"}
          className="gap-2 self-start sm:self-auto"
        >
          <RefreshCw size={14} aria-hidden="true" />
          Refresh
        </Button>
      </header>

      {state.status === "loading" ? (
        <div aria-label="Loading manager applications" aria-busy="true" className="space-y-3 p-5">
          {Array.from({ length: 3 }, (_, index) => (
            <div key={index} className="h-36 animate-pulse rounded-xl bg-muted/70" />
          ))}
        </div>
      ) : state.status === "error" ? (
        <div className="p-6 text-center">
          <p role="alert" className="text-sm text-destructive">{state.message}</p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setReloadKey((value) => value + 1)}
            className="mt-3"
          >
            Try again
          </Button>
        </div>
      ) : result.items.length === 0 ? (
        <p className="px-5 py-10 text-center text-sm text-muted-foreground">
          There are no manager applications awaiting review.
        </p>
      ) : (
        <>
          <div className="divide-y divide-border/70">
            {result.items.map((application) => (
              <article key={application.userId} className="p-5 sm:p-6">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                      <h3 className="text-base font-semibold text-foreground">
                        {application.businessName}
                      </h3>
                      <span className="text-xs text-muted-foreground">
                        Submitted {formatDate(application.submittedAt)}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {application.name || "Name not provided"} · {application.email || "Email not provided"}
                    </p>
                    <p className="mt-3 text-sm text-foreground">
                      {application.businessDescription || "No business description provided."}
                    </p>
                    <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                      <div>
                        <dt className="text-xs font-medium text-muted-foreground">Contact</dt>
                        <dd className="mt-1 text-foreground">{application.businessContactNumber}</dd>
                      </div>
                      <div>
                        <dt className="text-xs font-medium text-muted-foreground">Business address</dt>
                        <dd className="mt-1 text-foreground">{application.businessAddress}</dd>
                      </div>
                    </dl>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => setDecision({ application, outcome: "approved" })}
                      disabled={Boolean(pendingUserId)}
                      className="gap-1.5"
                    >
                      <Check size={15} aria-hidden="true" />
                      Approve
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setDecision({ application, outcome: "rejected" })}
                      disabled={Boolean(pendingUserId)}
                      className="gap-1.5"
                    >
                      <X size={15} aria-hidden="true" />
                      Reject
                    </Button>
                  </div>
                </div>
              </article>
            ))}
          </div>
          <footer className="flex items-center justify-between border-t border-border/70 px-5 py-4">
            <p className="text-xs text-muted-foreground">
              Page {result.pagination.currentPage} of {Math.max(result.pagination.totalPages, 1)}
              {" · "}{result.pagination.totalCount} pending
            </p>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label="Previous applications page"
                disabled={page <= 1}
                onClick={() => setPage((value) => value - 1)}
              >
                <ChevronLeft size={16} aria-hidden="true" />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label="Next applications page"
                disabled={page >= result.pagination.totalPages}
                onClick={() => setPage((value) => value + 1)}
              >
                <ChevronRight size={16} aria-hidden="true" />
              </Button>
            </div>
          </footer>
        </>
      )}

      <ConfirmDialog
        open={Boolean(decision)}
        title={decision?.outcome === "approved" ? "Approve manager application?" : "Reject manager application?"}
        description={decision?.outcome === "approved"
          ? `Approving ${decision?.application.businessName} changes this customer account to a catering manager.`
          : `Rejecting ${decision?.application.businessName} will keep this account as a customer. The applicant can submit again later.`}
        confirmLabel={decision?.outcome === "approved" ? "Approve application" : "Reject application"}
        pendingLabel="Saving..."
        destructive={decision?.outcome === "rejected"}
        pending={Boolean(pendingUserId)}
        onOpenChange={(open) => {
          if (!open) setDecision(null);
        }}
        onConfirm={reviewApplication}
      />
    </section>
  );
}
