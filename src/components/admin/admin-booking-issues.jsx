"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  CircleDot,
  LifeBuoy,
  Search,
  ShieldAlert,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { apiRequest, ApiError } from "@/lib/api-client";
import {
  BookingIssueError,
  BookingIssuePagination,
  BookingIssueSkeleton,
  BookingIssueStatusBadge,
} from "@/components/booking-issues/booking-issue-components";
import {
  bookingIssueStatuses,
  bookingIssueTypes,
  formatIssueDate,
  isAdminBookingDetails,
  isBookingIssueList,
  isBookingIssueSummary,
  redirectForIssueAuthError,
} from "@/components/booking-issues/booking-issue-utils";

const PAGE_SIZE = 20;

const summaryCards = [
  { title: "Total Issues", key: "totalIssues", icon: LifeBuoy },
  { title: "Open Issues", key: "openIssues", icon: CircleDot },
  { title: "Under Review", key: "underReviewIssues", icon: AlertTriangle },
  { title: "Resolved Issues", key: "resolvedIssues", icon: CheckCircle2 },
];

function SummaryCard({ title, value, icon: Icon, loading }) {
  return (
    <article className="rounded-2xl border border-border/80 bg-card p-4 shadow-sm sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-muted-foreground">{title}</p>
          {loading ? (
            <div role="status" aria-label={`Loading ${title}`} className="mt-3 h-8 w-20 animate-pulse rounded bg-muted" />
          ) : (
            <p className="mt-2 text-2xl font-semibold tracking-tight text-foreground">{value}</p>
          )}
        </div>
        <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Icon size={19} aria-hidden="true" />
        </span>
      </div>
    </article>
  );
}

function CustomerCell({ issue, booking }) {
  return (
    <div className="min-w-0">
      <p className="truncate text-sm font-medium text-foreground">
        {booking?.customer?.name || "Customer unavailable"}
      </p>
      <p className="mt-1 truncate text-xs text-muted-foreground">
        {booking?.customer?.email || `Customer ID ${issue.customerId}`}
      </p>
    </div>
  );
}

function BusinessCell({ issue, booking }) {
  return (
    <div className="min-w-0">
      <p className="truncate text-sm font-medium text-foreground">
        {booking?.package?.name || "Package details unavailable"}
      </p>
      <p className="mt-1 truncate text-xs text-muted-foreground">
        {booking?.manager?.name
          ? `Manager: ${booking.manager.name}`
          : `Manager ID ${issue.managerId}`}
      </p>
    </div>
  );
}

function IssueTableRow({ issue, booking }) {
  return (
    <tr className="border-t border-border/70">
      <td className="min-w-0 px-2 py-4 2xl:px-3">
        <span className="block max-w-36 truncate font-mono text-xs text-muted-foreground">
          {issue.id}
        </span>
      </td>
      <td className="min-w-0 px-2 py-4 2xl:px-3"><CustomerCell issue={issue} booking={booking} /></td>
      <td className="min-w-0 px-2 py-4 2xl:px-3"><BusinessCell issue={issue} booking={booking} /></td>
      <td className="min-w-0 break-words px-2 py-4 text-sm text-foreground 2xl:px-3">
        {issue.type}
      </td>
      <td className="min-w-0 px-2 py-4 2xl:px-3"><BookingIssueStatusBadge status={issue.status} /></td>
      <td className="whitespace-nowrap px-2 py-4 text-sm text-muted-foreground 2xl:px-3">
        {formatIssueDate(issue.createdAt)}
      </td>
      <td className="px-2 py-4 text-right 2xl:px-3">
        <Button asChild type="button" variant="ghost" size="sm" className="max-w-full whitespace-nowrap px-2">
          <Link href={`/dashboard/admin/booking-issues/${encodeURIComponent(issue.id)}`}>
            View details
          </Link>
        </Button>
      </td>
    </tr>
  );
}

function IssueCard({ issue, booking }) {
  return (
    <article className="rounded-2xl border border-border/70 bg-background/60 p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-foreground">{issue.type}</p>
          <p className="mt-1 truncate font-mono text-[11px] text-muted-foreground">{issue.id}</p>
        </div>
        <BookingIssueStatusBadge status={issue.status} />
      </div>
      <dl className="mt-4 space-y-3 text-sm">
        <div>
          <dt className="text-xs text-muted-foreground">Customer</dt>
          <dd className="mt-1"><CustomerCell issue={issue} booking={booking} /></dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Catering business / package</dt>
          <dd className="mt-1"><BusinessCell issue={issue} booking={booking} /></dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Reported</dt>
          <dd className="mt-1 text-muted-foreground">{formatIssueDate(issue.createdAt)}</dd>
        </div>
      </dl>
      <Button asChild variant="outline" className="mt-4 w-full">
        <Link href={`/dashboard/admin/booking-issues/${encodeURIComponent(issue.id)}`}>
          View details
        </Link>
      </Button>
    </article>
  );
}

export default function AdminBookingIssues() {
  const router = useRouter();
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [type, setType] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [summaryReloadKey, setSummaryReloadKey] = useState(0);
  const [requestState, setRequestState] = useState({
    key: null,
    result: null,
    bookings: {},
    error: "",
  });
  const [summaryState, setSummaryState] = useState({ key: null, result: null, error: "" });
  const requestKey = `${page}:${search}:${status}:${type}:${reloadKey}`;
  const summaryKey = String(summaryReloadKey);

  useEffect(() => {
    const controller = new AbortController();

    async function loadIssues() {
      try {
        const query = new URLSearchParams({
          page: String(page),
          limit: String(PAGE_SIZE),
          sort: "created_desc",
        });
        if (search) query.set("search", search);
        if (status) query.set("status", status);
        if (type) query.set("type", type);

        const result = await apiRequest(
          `/admin/booking-issues?${query.toString()}`,
          { authenticated: true, signal: controller.signal },
        );
        if (!isBookingIssueList(result)) {
          throw new Error("The CaterPro API returned invalid booking issue data.");
        }

        const bookingIds = [...new Set(result.items.map((issue) => issue.bookingId))];
        const bookingEntries = await Promise.all(bookingIds.map(async (bookingId) => {
          try {
            const booking = await apiRequest(
              `/bookings/admin/${encodeURIComponent(bookingId)}`,
              { authenticated: true, signal: controller.signal },
            );
            return [bookingId, isAdminBookingDetails(booking) ? booking : null];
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
          "/dashboard/admin/booking-issues",
        )) return;
        setRequestState({
          key: requestKey,
          result: null,
          bookings: {},
          error: error instanceof Error ? error.message : "Unable to load booking issues.",
        });
      }
    }

    loadIssues();
    return () => controller.abort();
  }, [page, search, status, type, reloadKey, requestKey, router]);

  useEffect(() => {
    const controller = new AbortController();
    apiRequest("/admin/booking-issues/summary", {
      authenticated: true,
      signal: controller.signal,
    })
      .then((result) => {
        if (!isBookingIssueSummary(result)) {
          throw new Error("The CaterPro API returned invalid booking issue summary data.");
        }
        setSummaryState({ key: summaryKey, result, error: "" });
      })
      .catch((error) => {
        if (error?.name === "AbortError" || controller.signal.aborted) return;
        if (redirectForIssueAuthError(
          error,
          router,
          "/dashboard/admin/booking-issues",
        )) return;
        setSummaryState({
          key: summaryKey,
          result: null,
          error: error instanceof Error ? error.message : "Unable to load issue summary.",
        });
      });
    return () => controller.abort();
  }, [summaryKey, router]);

  const currentList = requestState.key === requestKey;
  const result = currentList ? requestState.result : null;
  const listError = currentList ? requestState.error : "";
  const issues = result?.items || [];
  const bookings = currentList ? requestState.bookings : {};
  const currentSummary = summaryState.key === summaryKey;
  const summary = currentSummary ? summaryState.result : null;
  const summaryError = currentSummary ? summaryState.error : "";

  function applyFilters(event) {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  }

  function changeFilter(setter, value) {
    setter(value);
    setPage(1);
  }

  function retryAll() {
    setReloadKey((value) => value + 1);
    setSummaryReloadKey((value) => value + 1);
  }

  return (
    <div className="min-w-0 space-y-7">
      <header>
        <nav aria-label="Breadcrumb" className="mb-3 text-xs text-muted-foreground">
          <ol className="flex items-center gap-2">
            <li>
              <Link href="/dashboard/admin" className="transition-colors hover:text-primary">
                Admin
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="font-medium text-foreground">Booking issues</li>
          </ol>
        </nav>
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-primary">
          Administrator
        </p>
        <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          Booking Issues
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-base">
          Review customer reports, follow up on service concerns, and communicate resolutions.
        </p>
      </header>

      {summaryError ? (
        <BookingIssueError
          message={summaryError}
          onRetry={() => setSummaryReloadKey((value) => value + 1)}
        />
      ) : (
        <section aria-label="Issue summary" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {summaryCards.map(({ title, key, icon }) => (
            <SummaryCard
              key={key}
              title={title}
              value={summary?.[key] ?? 0}
              icon={icon}
              loading={!currentSummary}
            />
          ))}
        </section>
      )}

      {listError ? (
        <BookingIssueError message={listError} onRetry={retryAll} />
      ) : (
        <section className="overflow-hidden rounded-3xl border border-border/80 bg-card shadow-sm">
          <div className="border-b border-border/70 p-5 sm:px-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-semibold text-foreground">Reported issues</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  {result ? `${result.pagination.totalCount} reports` : "Search and filter issue reports"}
                </p>
              </div>
              <ShieldAlert size={20} className="text-primary" aria-hidden="true" />
            </div>
            <form onSubmit={applyFilters} className="mt-4 grid gap-3 sm:grid-cols-[minmax(14rem,1fr)_12rem_14rem_auto]">
              <label className="relative block">
                <span className="sr-only">Search issues</span>
                <Search
                  size={16}
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                />
                <input
                  type="search"
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  maxLength={100}
                  placeholder="Search issue, booking, or customer"
                  className="min-h-11 w-full rounded-xl border border-border bg-background pl-9 pr-3 text-sm text-foreground outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring/50"
                />
              </label>
              <label>
                <span className="sr-only">Filter issues by status</span>
                <select
                  value={status}
                  onChange={(event) => changeFilter(setStatus, event.target.value)}
                  className="min-h-11 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground"
                >
                  <option value="">All statuses</option>
                  {bookingIssueStatuses.map((issueStatus) => (
                    <option key={issueStatus} value={issueStatus}>{issueStatus}</option>
                  ))}
                </select>
              </label>
              <label>
                <span className="sr-only">Filter issues by type</span>
                <select
                  value={type}
                  onChange={(event) => changeFilter(setType, event.target.value)}
                  className="min-h-11 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground"
                >
                  <option value="">All issue types</option>
                  {bookingIssueTypes.map((issueType) => (
                    <option key={issueType} value={issueType}>{issueType}</option>
                  ))}
                </select>
              </label>
              <Button type="submit" className="min-h-11">Search</Button>
            </form>
          </div>

          {result === null ? (
            <div className="p-4 sm:p-5"><BookingIssueSkeleton rows={5} /></div>
          ) : issues.length === 0 ? (
            <div className="px-5 py-14 text-center">
              <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-muted text-primary">
                <LifeBuoy size={22} aria-hidden="true" />
              </span>
              <h3 className="mt-4 font-semibold text-foreground">No booking issues found</h3>
              <p className="mt-2 text-sm text-muted-foreground">
                Try changing or clearing the search and filters.
              </p>
            </div>
          ) : (
            <>
              <div className="hidden min-w-0 max-w-full overflow-x-auto xl:block">
                <table className="w-full table-fixed border-collapse text-left">
                  <colgroup>
                    <col style={{ width: "12%" }} />
                    <col style={{ width: "16%" }} />
                    <col style={{ width: "19%" }} />
                    <col style={{ width: "14%" }} />
                    <col style={{ width: "13%" }} />
                    <col style={{ width: "12%" }} />
                    <col style={{ width: "14%" }} />
                  </colgroup>
                  <thead className="bg-muted/40 text-xs text-muted-foreground">
                    <tr>
                      <th scope="col" className="break-words px-2 py-3 font-medium 2xl:px-3">Issue ID</th>
                      <th scope="col" className="break-words px-2 py-3 font-medium 2xl:px-3">Customer</th>
                      <th scope="col" className="break-words px-2 py-3 font-medium 2xl:px-3">Catering business / package</th>
                      <th scope="col" className="break-words px-2 py-3 font-medium 2xl:px-3">Issue type</th>
                      <th scope="col" className="break-words px-2 py-3 font-medium 2xl:px-3">Status</th>
                      <th scope="col" className="break-words px-2 py-3 font-medium 2xl:px-3">Reported</th>
                      <th scope="col" className="break-words px-2 py-3 text-right font-medium 2xl:px-3">Details</th>
                    </tr>
                  </thead>
                  <tbody>
                    {issues.map((issue) => (
                      <IssueTableRow
                        key={issue.id}
                        issue={issue}
                        booking={bookings[issue.bookingId]}
                      />
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="space-y-3 p-4 xl:hidden">
                {issues.map((issue) => (
                  <IssueCard
                    key={issue.id}
                    issue={issue}
                    booking={bookings[issue.bookingId]}
                  />
                ))}
              </div>
              <BookingIssuePagination
                pagination={result.pagination}
                onPageChange={setPage}
              />
            </>
          )}
        </section>
      )}
    </div>
  );
}
