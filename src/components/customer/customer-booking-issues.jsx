"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, LifeBuoy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { apiRequest, ApiError } from "@/lib/api-client";
import {
  BookingIssueError,
  BookingIssuePagination,
  BookingIssueSkeleton,
  BookingIssueStatusBadge,
  CustomerBookingIssueDetailsDialog,
} from "@/components/booking-issues/booking-issue-components";
import {
  formatIssueDate,
  isBookingDetails,
  isBookingIssueList,
  redirectForIssueAuthError,
} from "@/components/booking-issues/booking-issue-utils";

const PAGE_SIZE = 20;

function BookingReference({ issue, booking }) {
  return (
    <div className="min-w-0">
      <Link
        href={`/dashboard/customer/bookings/${encodeURIComponent(issue.bookingId)}`}
        className="font-mono text-xs font-medium text-primary underline-offset-4 hover:underline"
      >
        {issue.bookingId}
      </Link>
      <p className="mt-1 truncate text-xs text-muted-foreground">
        {booking?.package?.name || "Package details unavailable"}
      </p>
    </div>
  );
}

function IssueRow({ issue, booking, onView }) {
  return (
    <tr className="border-t border-border/70">
      <td className="px-5 py-4">
        <p className="max-w-48 truncate text-sm font-medium text-foreground">{issue.type}</p>
        <p className="mt-1 max-w-48 truncate font-mono text-[11px] text-muted-foreground">{issue.id}</p>
      </td>
      <td className="px-5 py-4">
        <BookingReference issue={issue} booking={booking} />
      </td>
      <td className="whitespace-nowrap px-5 py-4 text-sm text-muted-foreground">
        {formatIssueDate(issue.createdAt)}
      </td>
      <td className="px-5 py-4">
        <BookingIssueStatusBadge status={issue.status} />
      </td>
      <td className="px-5 py-4 text-right">
        <Button type="button" variant="ghost" size="sm" onClick={() => onView(issue)}>
          View details
        </Button>
      </td>
    </tr>
  );
}

function IssueCard({ issue, booking, onView }) {
  return (
    <article className="rounded-2xl border border-border/70 bg-background/60 p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate text-sm font-semibold text-foreground">{issue.type}</h3>
          <p className="mt-1 truncate font-mono text-[11px] text-muted-foreground">{issue.id}</p>
        </div>
        <BookingIssueStatusBadge status={issue.status} />
      </div>
      <div className="mt-4">
        <p className="mb-1 text-xs text-muted-foreground">Booking reference · {formatIssueDate(issue.createdAt)}</p>
        <BookingReference issue={issue} booking={booking} />
      </div>
      <Button type="button" variant="outline" className="mt-4 w-full" onClick={() => onView(issue)}>
        View details
      </Button>
    </article>
  );
}

export default function CustomerBookingIssues() {
  const router = useRouter();
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);
  const [selectedIssue, setSelectedIssue] = useState(null);
  const [requestState, setRequestState] = useState({
    key: null,
    result: null,
    bookings: {},
    error: "",
  });
  const requestKey = `${page}:${reloadKey}`;

  useEffect(() => {
    const controller = new AbortController();

    async function loadIssues() {
      try {
        const result = await apiRequest(
          `/customer/booking-issues?page=${page}&limit=${PAGE_SIZE}`,
          { authenticated: true, signal: controller.signal },
        );
        if (!isBookingIssueList(result)) {
          throw new Error("The CaterPro API returned invalid booking issue data.");
        }

        const bookingIds = [...new Set(result.items.map((issue) => issue.bookingId))];
        const bookingEntries = await Promise.all(bookingIds.map(async (bookingId) => {
          try {
            const booking = await apiRequest(
              `/customer/bookings/${encodeURIComponent(bookingId)}`,
              { authenticated: true, signal: controller.signal },
            );
            return [bookingId, isBookingDetails(booking) ? booking : null];
          } catch (error) {
            if (error?.name === "AbortError" || controller.signal.aborted) throw error;
            if (
              error instanceof ApiError
              && (error.status === 401 || error.status === 403)
            ) throw error;
            return [bookingId, null];
          }
        }));

        if (controller.signal.aborted) return;
        setRequestState({
          key: requestKey,
          result,
          bookings: Object.fromEntries(bookingEntries),
          error: "",
        });
      } catch (error) {
        if (error?.name === "AbortError" || controller.signal.aborted) return;
        if (redirectForIssueAuthError(
          error,
          router,
          "/dashboard/customer/issues",
        )) return;
        setRequestState({
          key: requestKey,
          result: null,
          bookings: {},
          error: error instanceof Error ? error.message : "Unable to load your issues.",
        });
      }
    }

    loadIssues();
    return () => controller.abort();
  }, [page, reloadKey, requestKey, router]);

  const currentRequest = requestState.key === requestKey;
  const loading = !currentRequest;
  const result = currentRequest ? requestState.result : null;
  const error = currentRequest ? requestState.error : "";
  const issues = result?.items || [];
  const bookings = currentRequest ? requestState.bookings : {};

  return (
    <div className="space-y-7">
      <header>
        <nav aria-label="Breadcrumb" className="mb-3 text-xs text-muted-foreground">
          <ol className="flex items-center gap-2">
            <li>
              <Link href="/dashboard/customer" className="transition-colors hover:text-primary">
                Customer
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="font-medium text-foreground">My issues</li>
          </ol>
        </nav>
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-primary">
          Customer support
        </p>
        <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          My Issues
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-base">
          Track reports about your bookings and read updates from the CaterPro team.
        </p>
      </header>

      {error ? (
        <BookingIssueError
          message={error}
          onRetry={() => setReloadKey((value) => value + 1)}
        />
      ) : (
        <section className="overflow-hidden rounded-3xl border border-border/80 bg-card shadow-sm">
          <div className="flex items-center justify-between gap-3 border-b border-border/70 px-5 py-4 sm:px-6">
            <div>
              <h2 className="font-semibold text-foreground">Reported issues</h2>
              <p className="mt-1 text-xs text-muted-foreground">
                {result ? `${result.pagination.totalCount} reports` : "Your submitted reports"}
              </p>
            </div>
            <LifeBuoy className="text-primary" size={20} aria-hidden="true" />
          </div>

          {loading ? (
            <div className="p-4 sm:p-5"><BookingIssueSkeleton /></div>
          ) : issues.length === 0 ? (
            <div className="px-5 py-14 text-center">
              <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-muted text-primary">
                <LifeBuoy size={22} aria-hidden="true" />
              </span>
              <h3 className="mt-4 font-semibold text-foreground">No issues reported</h3>
              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted-foreground">
                If a confirmed booking needs attention, you can report it from its details page.
              </p>
              <Button
                asChild
                variant="outline"
                className="mt-4"
              >
                <Link href="/dashboard/customer/bookings">
                  View my bookings <ArrowRight size={15} aria-hidden="true" />
                </Link>
              </Button>
            </div>
          ) : (
            <>
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[760px] border-collapse text-left">
                  <thead className="bg-muted/40 text-xs text-muted-foreground">
                    <tr>
                      <th scope="col" className="px-5 py-3 font-medium">Issue type</th>
                      <th scope="col" className="px-5 py-3 font-medium">Booking / package</th>
                      <th scope="col" className="px-5 py-3 font-medium">Reported</th>
                      <th scope="col" className="px-5 py-3 font-medium">Status</th>
                      <th scope="col" className="px-5 py-3 text-right font-medium">Details</th>
                    </tr>
                  </thead>
                  <tbody>
                    {issues.map((issue) => (
                      <IssueRow
                        key={issue.id}
                        issue={issue}
                        booking={bookings[issue.bookingId]}
                        onView={setSelectedIssue}
                      />
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="space-y-3 p-4 md:hidden">
                {issues.map((issue) => (
                  <IssueCard
                    key={issue.id}
                    issue={issue}
                    booking={bookings[issue.bookingId]}
                    onView={setSelectedIssue}
                  />
                ))}
              </div>
              <BookingIssuePagination
                pagination={result.pagination}
                onPageChange={setPage}
                disabled={loading}
              />
            </>
          )}
        </section>
      )}

      <CustomerBookingIssueDetailsDialog
        issue={selectedIssue}
        booking={selectedIssue ? bookings[selectedIssue.bookingId] : null}
        onOpenChange={(open) => {
          if (!open) setSelectedIssue(null);
        }}
      />
    </div>
  );
}
