"use client";

import { useEffect, useState } from "react";
import { Dialog } from "@base-ui/react/dialog";
import {
  CalendarDays,
  ClipboardList,
  Mail,
  Search,
  UserRound,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { apiRequest } from "@/lib/api-client";

const CUSTOMER_PAGE_SIZE = 20;
const BOOKING_PAGE_SIZE = 8;

const currencyFormatter = new Intl.NumberFormat("en-BD", {
  style: "currency",
  currency: "BDT",
  maximumFractionDigits: 0,
});

function isNonNegativeInteger(value) {
  return Number.isInteger(value) && value >= 0;
}

function isCustomer(value) {
  return (
    value !== null &&
    typeof value === "object" &&
    typeof value.id === "string" &&
    (typeof value.name === "string" || value.name === null) &&
    (typeof value.email === "string" || value.email === null) &&
    (typeof value.image === "string" || value.image === null) &&
    (typeof value.createdAt === "string" || value.createdAt === null) &&
    typeof value.active === "boolean" &&
    isNonNegativeInteger(value.totalBookings)
  );
}

function isPagination(value) {
  return (
    value !== null &&
    typeof value === "object" &&
    isNonNegativeInteger(value.totalCount) &&
    Number.isInteger(value.currentPage) &&
    Number.isInteger(value.totalPages) &&
    Number.isInteger(value.pageSize)
  );
}

function isCustomerList(value) {
  return (
    value !== null &&
    typeof value === "object" &&
    Array.isArray(value.items) &&
    value.items.every(isCustomer) &&
    isPagination(value.pagination)
  );
}

function isBooking(value) {
  return (
    value !== null &&
    typeof value === "object" &&
    typeof value.id === "string" &&
    typeof value.packageName === "string" &&
    typeof value.eventDate === "string" &&
    isNonNegativeInteger(value.guestCount) &&
    typeof value.totalPrice === "number" &&
    Number.isFinite(value.totalPrice) &&
    value.totalPrice >= 0 &&
    typeof value.bookingStatus === "string" &&
    typeof value.paymentStatus === "string"
  );
}

function isCustomerDetails(value) {
  return (
    value !== null &&
    typeof value === "object" &&
    isCustomer(value.customer) &&
    value.bookingHistory !== null &&
    typeof value.bookingHistory === "object" &&
    Array.isArray(value.bookingHistory.items) &&
    value.bookingHistory.items.every(isBooking) &&
    isPagination(value.bookingHistory.pagination)
  );
}

function isRoleUpdate(value) {
  return (
    value !== null &&
    typeof value === "object" &&
    typeof value.id === "string" &&
    ["Customer", "Catering Manager", "Admin"].includes(value.role) &&
    typeof value.active === "boolean"
  );
}

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-BD", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

function formatCurrency(value) {
  return currencyFormatter.format(value);
}

function formatStatus(value) {
  return value
    .split(/[_-]/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function CustomerAvatar({ customer }) {
  const [imageFailed, setImageFailed] = useState(false);
  const showImage =
    typeof customer.image === "string" && customer.image && !imageFailed;

  return (
    <span
      aria-hidden="true"
      className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary/10 text-sm font-semibold text-primary"
    >
      {showImage ? (
        // Better Auth profile images can be hosted by OAuth providers.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={customer.image}
          alt=""
          onError={() => setImageFailed(true)}
          className="size-full object-cover"
        />
      ) : customer.name ? (
        customer.name.slice(0, 1).toUpperCase()
      ) : (
        <UserRound size={18} aria-hidden="true" />
      )}
    </span>
  );
}

function AccountStatus({ active }) {
  return (
    <span
      className={`inline-flex min-h-7 items-center rounded-full px-2.5 text-xs font-semibold ${
        active
          ? "bg-primary/10 text-primary"
          : "bg-muted text-muted-foreground"
      }`}
    >
      {active ? "Active" : "Inactive"}
    </span>
  );
}

function CustomerTableRows({ customers, loading, onViewDetails }) {
  if (loading) {
    return Array.from({ length: 5 }, (_, index) => (
      <tr key={index} aria-hidden="true">
        <td colSpan={5} className="px-5 py-4">
          <div className="h-7 animate-pulse rounded bg-muted" />
        </td>
      </tr>
    ));
  }

  if (customers.length === 0) {
    return (
      <tr>
        <td colSpan={5} className="px-5 py-12 text-center text-sm text-muted-foreground">
          No customers found.
        </td>
      </tr>
    );
  }

  return customers.map((customer) => (
    <tr key={customer.id} className="border-t border-border/70">
      <td className="px-5 py-4">
        <div className="flex min-w-56 items-center gap-3">
          <CustomerAvatar customer={customer} />
          <div className="min-w-0">
            <p className="truncate font-medium text-foreground">
              {customer.name || "Name not provided"}
            </p>
            <p className="mt-0.5 truncate text-xs text-muted-foreground">
              {customer.email || "Email not provided"}
            </p>
          </div>
        </div>
      </td>
      <td className="whitespace-nowrap px-5 py-4 text-muted-foreground">
        {formatDate(customer.createdAt)}
      </td>
      <td className="px-5 py-4 font-medium text-foreground">
        {customer.totalBookings}
      </td>
      <td className="px-5 py-4">
        <AccountStatus active={customer.active} />
      </td>
      <td className="px-5 py-4 text-right">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => onViewDetails(customer)}
        >
          View details
        </Button>
      </td>
    </tr>
  ));
}

function CustomerCards({ customers, loading, onViewDetails }) {
  if (loading) {
    return (
      <div className="space-y-3 p-4 md:hidden">
        {Array.from({ length: 4 }, (_, index) => (
          <div
            key={index}
            className="h-36 animate-pulse rounded-xl border border-border/70 bg-muted/50"
          />
        ))}
      </div>
    );
  }

  if (customers.length === 0) {
    return (
      <p className="border-t border-border/70 px-5 py-10 text-center text-sm text-muted-foreground md:hidden">
        No customers found.
      </p>
    );
  }

  return (
    <div className="space-y-3 border-t border-border/70 p-4 md:hidden">
      {customers.map((customer) => (
        <article
          key={customer.id}
          className="rounded-xl border border-border/70 bg-background/70 p-4"
        >
          <div className="flex items-center gap-3">
            <CustomerAvatar customer={customer} />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-foreground">
                {customer.name || "Name not provided"}
              </p>
              <p className="truncate text-xs text-muted-foreground">
                {customer.email || "Email not provided"}
              </p>
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between gap-3">
            <div className="space-y-2">
              <AccountStatus active={customer.active} />
              <p className="text-xs text-muted-foreground">
                {customer.totalBookings} bookings · Joined {formatDate(customer.createdAt)}
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onViewDetails(customer)}
            >
              View details
            </Button>
          </div>
        </article>
      ))}
    </div>
  );
}

function BookingStatus({ value, payment = false }) {
  const color = payment
    ? value === "paid"
      ? "bg-primary/10 text-primary"
      : value === "due"
        ? "bg-destructive/10 text-destructive"
        : "bg-muted text-muted-foreground"
    : value === "completed" || value === "confirmed"
      ? "bg-primary/10 text-primary"
      : value === "rejected" || value === "cancelled"
        ? "bg-destructive/10 text-destructive"
        : "bg-muted text-muted-foreground";

  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${color}`}>
      {formatStatus(value)}
    </span>
  );
}

function BookingHistory({ bookingHistory, loading, onPageChange }) {
  if (loading) {
    return (
      <div role="status" aria-label="Loading booking history" className="mt-4 space-y-3">
        {Array.from({ length: 3 }, (_, index) => (
          <div
            key={index}
            className="h-24 animate-pulse rounded-xl border border-border/70 bg-muted/50"
          />
        ))}
      </div>
    );
  }

  if (bookingHistory.items.length === 0) {
    return (
      <p className="mt-4 rounded-xl border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
        This customer has no bookings yet.
      </p>
    );
  }

  return (
    <>
      <div className="mt-4 space-y-3">
        {bookingHistory.items.map((booking) => (
          <article
            key={booking.id}
            className="rounded-xl border border-border/70 bg-background/70 p-4"
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <h3 className="truncate text-sm font-semibold text-foreground">
                  {booking.packageName}
                </h3>
                <p className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                  <CalendarDays size={14} aria-hidden="true" />
                  Event date: {formatDate(booking.eventDate)}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {booking.guestCount} guests · Booked {formatDate(booking.createdAt)}
                </p>
              </div>
              <p className="shrink-0 text-sm font-semibold text-foreground">
                {formatCurrency(booking.totalPrice)}
              </p>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <BookingStatus value={booking.bookingStatus} />
              <BookingStatus value={booking.paymentStatus} payment />
            </div>
          </article>
        ))}
      </div>

      {bookingHistory.pagination.totalPages > 1 && (
        <div className="mt-4 flex items-center justify-between gap-3">
          <p className="text-xs text-muted-foreground">
            Page {bookingHistory.pagination.currentPage} of {bookingHistory.pagination.totalPages}
          </p>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onPageChange((page) => Math.max(1, page - 1))}
              disabled={bookingHistory.pagination.currentPage <= 1}
            >
              Previous
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onPageChange((page) => page + 1)}
              disabled={
                bookingHistory.pagination.currentPage >=
                bookingHistory.pagination.totalPages
              }
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </>
  );
}

function CustomerDetails({
  customerId,
  state,
  loading,
  roleBusy,
  onClose,
  onRetry,
  onRoleChange,
  onHistoryPageChange,
}) {
  const [role, setRole] = useState("Customer");
  const result = state.result;

  function submitRoleChange(event) {
    event.preventDefault();
    if (role !== "Customer" && !roleBusy) onRoleChange(role);
  }

  return (
    <Dialog.Root
      open={Boolean(customerId)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-foreground/35 backdrop-blur-[2px]" />
        <Dialog.Viewport className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-5">
          <Dialog.Popup className="max-h-[92vh] w-full overflow-y-auto rounded-t-3xl border border-border/80 bg-card p-5 shadow-2xl outline-none sm:max-w-4xl sm:rounded-3xl sm:p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <Dialog.Title className="text-base font-semibold text-foreground">
                  Customer details
                </Dialog.Title>
                <Dialog.Description className="mt-1 text-sm text-muted-foreground">
                  Account information and booking history.
                </Dialog.Description>
              </div>
              <Dialog.Close
                type="button"
                aria-label="Close customer details"
                className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
              >
                <X size={17} aria-hidden="true" />
              </Dialog.Close>
            </div>

            {loading ? (
              <div role="status" aria-label="Loading customer details" className="mt-5 space-y-3">
                <div className="h-20 animate-pulse rounded-xl bg-muted" />
                <div className="h-32 animate-pulse rounded-xl bg-muted" />
              </div>
            ) : state.error ? (
              <div role="alert" className="mt-5 rounded-xl bg-destructive/5 p-4 text-sm text-destructive">
                <p>Customer details could not be loaded: {state.error}</p>
                <Button type="button" variant="outline" className="mt-3" onClick={onRetry}>
                  Retry
                </Button>
              </div>
            ) : result ? (
              <>
                <div className="mt-5 flex flex-col gap-5 rounded-xl border border-border/70 bg-background/70 p-4 sm:flex-row sm:items-center">
                  <div className="flex min-w-0 items-center gap-3 sm:flex-1">
                    <CustomerAvatar customer={result.customer} />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-foreground">
                        {result.customer.name || "Name not provided"}
                      </p>
                      <p className="mt-1 flex min-w-0 items-center gap-1.5 truncate text-xs text-muted-foreground">
                        <Mail size={13} aria-hidden="true" />
                        {result.customer.email || "Email not provided"}
                      </p>
                    </div>
                  </div>
                  <dl className="grid gap-4 sm:grid-cols-3">
                    <div>
                      <dt className="text-xs text-muted-foreground">Account status</dt>
                      <dd className="mt-1">
                        <AccountStatus active={result.customer.active} />
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-muted-foreground">Total bookings</dt>
                      <dd className="mt-1 text-sm font-semibold text-foreground">
                        {result.customer.totalBookings}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-muted-foreground">Joined</dt>
                      <dd className="mt-1 text-sm font-semibold text-foreground">
                        {formatDate(result.customer.createdAt)}
                      </dd>
                    </div>
                  </dl>
                </div>

                <form
                  onSubmit={submitRoleChange}
                  className="mt-4 flex flex-col gap-3 rounded-xl border border-border/70 p-4 sm:flex-row sm:items-end sm:justify-between"
                >
                  <div>
                    <p className="text-xs font-medium text-muted-foreground">Account role</p>
                    <p className="mt-1 text-sm font-semibold text-foreground">Customer</p>
                  </div>
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
                    <label className="text-xs font-medium text-muted-foreground">
                      Change role
                      <select
                        value={role}
                        onChange={(event) => setRole(event.target.value)}
                        disabled={roleBusy}
                        className="mt-1 min-h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground sm:w-52"
                      >
                        <option value="Customer">Customer</option>
                        <option value="Catering Manager">Catering Manager</option>
                        <option value="Admin">Admin</option>
                      </select>
                    </label>
                    <Button type="submit" disabled={roleBusy || role === "Customer"}>
                      {roleBusy ? "Saving..." : "Save role"}
                    </Button>
                  </div>
                  {role === "Admin" && (
                    <p className="text-xs text-destructive sm:basis-full">
                      Admin accounts have full access to the administration dashboard.
                    </p>
                  )}
                </form>

                <div className="mt-6">
                  <div className="flex items-center gap-2">
                    <ClipboardList size={17} className="text-primary" aria-hidden="true" />
                    <h3 className="text-sm font-semibold text-foreground">Booking history</h3>
                    <span className="text-xs text-muted-foreground">
                      ({result.bookingHistory.pagination.totalCount})
                    </span>
                  </div>
                  <BookingHistory
                    bookingHistory={result.bookingHistory}
                    loading={false}
                    onPageChange={onHistoryPageChange}
                  />
                </div>
              </>
            ) : (
              <BookingHistory
                bookingHistory={{ items: [], pagination: { currentPage: 1, totalPages: 0 } }}
                loading
                onPageChange={onHistoryPageChange}
              />
            )}
          </Dialog.Popup>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export default function AdminCustomers() {
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [roleBusy, setRoleBusy] = useState(false);
  const [requestState, setRequestState] = useState({
    key: null,
    result: null,
    error: "",
  });
  const [selectedCustomerId, setSelectedCustomerId] = useState(null);
  const [historyPage, setHistoryPage] = useState(1);
  const [detailsReloadKey, setDetailsReloadKey] = useState(0);
  const [detailsState, setDetailsState] = useState({
    key: null,
    result: null,
    error: "",
  });
  const requestKey = `${page}:${search}:${status}:${reloadKey}`;
  const detailsKey = selectedCustomerId
    ? `${selectedCustomerId}:${historyPage}:${detailsReloadKey}`
    : null;

  useEffect(() => {
    const controller = new AbortController();
    const query = new URLSearchParams({
      page: String(page),
      limit: String(CUSTOMER_PAGE_SIZE),
    });
    if (search) query.set("search", search);
    if (status) query.set("status", status);

    apiRequest(`/admin/customers?${query.toString()}`, {
      authenticated: true,
      signal: controller.signal,
    })
      .then((result) => {
        if (!isCustomerList(result)) {
          throw new Error("The CaterPro API returned invalid customer data.");
        }
        setRequestState({ key: requestKey, result, error: "" });
      })
      .catch((requestError) => {
        if (!controller.signal.aborted) {
          setRequestState({
            key: requestKey,
            result: null,
            error: requestError.message || "Unable to load customers.",
          });
        }
      });

    return () => controller.abort();
  }, [page, search, status, reloadKey, requestKey]);

  useEffect(() => {
    if (!selectedCustomerId) return undefined;
    const controller = new AbortController();
    const query = new URLSearchParams({
      page: String(historyPage),
      limit: String(BOOKING_PAGE_SIZE),
    });

    apiRequest(
      `/admin/customers/${encodeURIComponent(selectedCustomerId)}?${query.toString()}`,
      { authenticated: true, signal: controller.signal },
    )
      .then((result) => {
        if (!isCustomerDetails(result)) {
          throw new Error("The CaterPro API returned invalid customer details.");
        }
        setDetailsState({ key: detailsKey, result, error: "" });
      })
      .catch((requestError) => {
        if (!controller.signal.aborted) {
          setDetailsState({
            key: detailsKey,
            result: null,
            error: requestError.message || "Unable to load customer details.",
          });
        }
      });

    return () => controller.abort();
  }, [selectedCustomerId, historyPage, detailsReloadKey, detailsKey]);

  const isCurrentRequest = requestState.key === requestKey;
  const loading = !isCurrentRequest;
  const result = isCurrentRequest ? requestState.result : null;
  const error = isCurrentRequest ? requestState.error : "";
  const customers = result?.items || [];
  const pagination = result?.pagination;

  const isCurrentDetails = detailsState.key === detailsKey;
  const detailsLoading = Boolean(selectedCustomerId) && !isCurrentDetails;
  const customerDetails = isCurrentDetails ? detailsState : {
    key: detailsKey,
    result: null,
    error: "",
  };

  function applyFilters(event) {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
    setSelectedCustomerId(null);
  }

  function changeStatus(value) {
    setPage(1);
    setStatus(value);
    setSelectedCustomerId(null);
  }

  function viewDetails(customer) {
    if (customer.id === selectedCustomerId) {
      setSelectedCustomerId(null);
      return;
    }
    setDetailsState({ key: null, result: null, error: "" });
    setHistoryPage(1);
    setDetailsReloadKey(0);
    setSelectedCustomerId(customer.id);
  }

  async function changeCustomerRole(role) {
    if (!selectedCustomerId || roleBusy) return;
    setRoleBusy(true);
    try {
      const updatedUser = await apiRequest(
        `/users/${encodeURIComponent(selectedCustomerId)}/role`,
        {
          method: "PATCH",
          authenticated: true,
          body: { role },
        },
      );
      if (!isRoleUpdate(updatedUser) || updatedUser.id !== selectedCustomerId || updatedUser.role !== role) {
        throw new Error("The CaterPro API returned invalid role update data.");
      }

      toast.success(`${updatedUser.name || updatedUser.email || "User"} is now a ${role}.`);
      setSelectedCustomerId(null);
      setReloadKey((key) => key + 1);
    } catch (requestError) {
      toast.error(requestError instanceof Error ? requestError.message : "The user role could not be changed.");
    } finally {
      setRoleBusy(false);
    }
  }

  return (
    <div className="space-y-7">
      <header>
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-primary">
          Administrator
        </p>
        <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          Customers
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-base">
          Review customer accounts and their CaterPro booking history.
        </p>
      </header>

      <section className="overflow-hidden rounded-3xl border border-border/80 bg-card shadow-sm">
        <div className="flex flex-col gap-4 border-b border-border/70 p-5 sm:flex-row sm:items-end sm:justify-between sm:px-6">
          <div>
            <h2 className="font-semibold text-foreground">Customer accounts</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {pagination ? `${pagination.totalCount} customers` : "Search and filter customers"}
            </p>
          </div>
          <form
            onSubmit={applyFilters}
            className="grid gap-3 sm:grid-cols-[minmax(14rem,1fr)_10rem_auto]"
          >
            <label className="relative block">
              <span className="sr-only">Search customers by name or email</span>
              <Search
                size={16}
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
              />
              <input
                type="search"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Search customers"
                className="min-h-10 w-full rounded-xl border border-border bg-background pl-9 pr-3 text-sm text-foreground outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring/50"
              />
            </label>
            <label>
              <span className="sr-only">Filter by account status</span>
              <select
                value={status}
                onChange={(event) => changeStatus(event.target.value)}
                className="min-h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground"
              >
                <option value="">All statuses</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </label>
            <Button type="submit" className="min-h-10 gap-2">
              <Search size={15} aria-hidden="true" />
              Search
            </Button>
          </form>
        </div>

        {error ? (
          <div
            role="alert"
            className="flex flex-col gap-3 px-5 py-8 text-sm text-destructive sm:flex-row sm:items-center sm:justify-between sm:px-6"
          >
            <p>Customers could not be loaded: {error}</p>
            <Button
              type="button"
              variant="outline"
              onClick={() => setReloadKey((key) => key + 1)}
            >
              Retry
            </Button>
          </div>
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[820px] text-left text-sm">
                <thead className="bg-muted/50 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <th scope="col" className="px-5 py-3">Customer</th>
                    <th scope="col" className="px-5 py-3">Joined</th>
                    <th scope="col" className="px-5 py-3">Bookings</th>
                    <th scope="col" className="px-5 py-3">Status</th>
                    <th scope="col" className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody aria-busy={loading}>
                  <CustomerTableRows
                    customers={customers}
                    loading={loading}
                    onViewDetails={viewDetails}
                  />
                </tbody>
              </table>
            </div>
            <CustomerCards
              customers={customers}
              loading={loading}
              onViewDetails={viewDetails}
            />
          </>
        )}

        {!error && pagination && pagination.totalPages > 0 && (
          <div className="flex items-center justify-between gap-4 border-t border-border px-5 py-4 sm:px-6">
            <p className="text-sm text-muted-foreground">
              Page {pagination.currentPage} of {pagination.totalPages}
            </p>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                disabled={loading || page <= 1}
              >
                Previous
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => setPage((current) => current + 1)}
                disabled={loading || page >= pagination.totalPages}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </section>

      <CustomerDetails
        key={selectedCustomerId || "closed"}
        customerId={selectedCustomerId}
        state={customerDetails}
        loading={detailsLoading}
        roleBusy={roleBusy}
        onClose={() => setSelectedCustomerId(null)}
        onRetry={() => setDetailsReloadKey((key) => key + 1)}
        onRoleChange={changeCustomerRole}
        onHistoryPageChange={setHistoryPage}
      />
    </div>
  );
}
