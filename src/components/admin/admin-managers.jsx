"use client";

import { useEffect, useState } from "react";
import { Dialog } from "@base-ui/react/dialog";
import {
  RefreshCw,
  Search,
  UserRound,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import { apiRequest } from "@/lib/api-client";
import ManagerApplications from "@/components/admin/manager-applications";

const PAGE_SIZE = 20;

function isManagerRecord(value) {
  const role =
    typeof value?.role === "string"
      ? value.role.toLowerCase().replace(/[\s_-]+/g, "")
      : "";

  return (
    value !== null &&
    typeof value === "object" &&
    typeof value.id === "string" &&
    ["manager", "cateringmanager"].includes(role) &&
    (typeof value.name === "string" || value.name === null) &&
    (typeof value.email === "string" || value.email === null) &&
    (typeof value.image === "string" || value.image === null) &&
    typeof value.active === "boolean" &&
    (typeof value.createdAt === "string" || value.createdAt === null)
  );
}

function isManagerPage(value) {
  return (
    value !== null &&
    typeof value === "object" &&
    Array.isArray(value.items) &&
    value.items.every(isManagerRecord) &&
    value.pagination !== null &&
    typeof value.pagination === "object" &&
    Number.isInteger(value.pagination.totalCount) &&
    Number.isInteger(value.pagination.currentPage) &&
    Number.isInteger(value.pagination.totalPages) &&
    Number.isInteger(value.pagination.pageSize)
  );
}

function formatJoinedDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(date);
}

function ManagerAvatar({ manager }) {
  const [imageFailed, setImageFailed] = useState(false);
  const image = typeof manager.image === "string" && manager.image && !imageFailed;

  return (
    <span
      aria-hidden="true"
      className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary/10 text-sm font-semibold text-primary"
    >
      {image ? (
        // Better Auth profile images can be hosted by OAuth providers.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={manager.image}
          alt=""
          onError={() => setImageFailed(true)}
          className="size-full object-cover"
        />
      ) : manager.name ? (
        manager.name.slice(0, 1).toUpperCase()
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

function ManagerActions({ manager, busy, onDetails, onStatusChange }) {
  return (
    <div className="flex items-center justify-end gap-2">
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={() => onDetails(manager)}
        disabled={busy}
      >
        View details
      </Button>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => onStatusChange(manager)}
        disabled={busy}
      >
        {busy ? "Saving…" : manager.active ? "Deactivate" : "Activate"}
      </Button>
    </div>
  );
}

function ManagerTable({ managers, loading, busyManagerId, onDetails, onStatusChange }) {
  if (loading) {
    return Array.from({ length: 5 }, (_, index) => (
      <tr key={index} aria-hidden="true">
        <td colSpan={5} className="px-5 py-4">
          <div className="h-6 animate-pulse rounded bg-muted" />
        </td>
      </tr>
    ));
  }

  if (managers.length === 0) {
    return (
      <tr>
        <td colSpan={5} className="px-5 py-12 text-center text-sm text-muted-foreground">
          No catering managers found.
        </td>
      </tr>
    );
  }

  return managers.map((manager) => (
    <tr key={manager.id} className="border-t border-border/70">
      <td className="px-5 py-4">
        <div className="flex min-w-52 items-center gap-3">
          <ManagerAvatar manager={manager} />
          <span className="min-w-0">
            <span className="block truncate font-medium text-foreground">
              {manager.name || "Name not provided"}
            </span>
            <span className="mt-0.5 block text-xs text-muted-foreground">
              Catering Manager
            </span>
          </span>
        </div>
      </td>
      <td className="px-5 py-4 text-muted-foreground">{manager.email || "—"}</td>
      <td className="whitespace-nowrap px-5 py-4 text-muted-foreground">
        {formatJoinedDate(manager.createdAt)}
      </td>
      <td className="px-5 py-4">
        <AccountStatus active={manager.active} />
      </td>
      <td className="px-5 py-4">
        <ManagerActions
          manager={manager}
          busy={busyManagerId === manager.id}
          onDetails={onDetails}
          onStatusChange={onStatusChange}
        />
      </td>
    </tr>
  ));
}

function ManagerCards({ managers, loading, busyManagerId, onDetails, onStatusChange }) {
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

  if (managers.length === 0) {
    return (
      <p className="border-t border-border/70 px-5 py-10 text-center text-sm text-muted-foreground md:hidden">
        No catering managers found.
      </p>
    );
  }

  return (
    <div className="space-y-3 border-t border-border/70 p-4 md:hidden">
      {managers.map((manager) => (
        <article
          key={manager.id}
          className="rounded-xl border border-border/70 bg-background/70 p-4"
        >
          <div className="flex items-center gap-3">
            <ManagerAvatar manager={manager} />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-foreground">
                {manager.name || "Name not provided"}
              </p>
              <p className="truncate text-xs text-muted-foreground">
                {manager.email || "Email not provided"}
              </p>
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between gap-3">
            <div>
              <AccountStatus active={manager.active} />
              <p className="mt-2 text-xs text-muted-foreground">
                Joined {formatJoinedDate(manager.createdAt)}
              </p>
            </div>
            <div className="flex flex-col items-end gap-1">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => onDetails(manager)}
                disabled={busyManagerId === manager.id}
              >
                View details
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onStatusChange(manager)}
                disabled={busyManagerId === manager.id}
              >
                {busyManagerId === manager.id
                  ? "Saving…"
                  : manager.active
                    ? "Deactivate"
                    : "Activate"}
              </Button>
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}

function ManagerDetails({ managerId, state, onClose }) {
  const manager = state.key === managerId ? state.manager : null;
  const loading = state.key !== managerId || (!manager && !state.error);

  return (
    <Dialog.Root
      open={Boolean(managerId)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-foreground/35 backdrop-blur-[2px]" />
        <Dialog.Viewport className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto p-4">
          <Dialog.Popup className="max-h-[85vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-border bg-card p-5 shadow-2xl outline-none sm:p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <Dialog.Title className="text-base font-semibold text-foreground">
                  Manager details
                </Dialog.Title>
                <Dialog.Description className="mt-1 text-sm text-muted-foreground">
                  Account information for the selected catering manager.
                </Dialog.Description>
              </div>
              <Dialog.Close
                type="button"
                aria-label="Close manager details"
                className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
              >
                <X size={17} aria-hidden="true" />
              </Dialog.Close>
            </div>

            {loading ? (
              <div role="status" className="mt-5 h-24 animate-pulse rounded-xl bg-muted" />
            ) : state.error ? (
              <p role="alert" className="mt-5 rounded-xl bg-destructive/5 p-4 text-sm text-destructive">
                Manager details could not be loaded: {state.error}
              </p>
            ) : manager ? (
              <div className="mt-5 flex flex-col gap-5 sm:flex-row sm:items-center">
                <div className="flex items-center gap-3 sm:w-64">
                  <ManagerAvatar manager={manager} />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-foreground">
                      {manager.name || "Name not provided"}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {manager.email || "Email not provided"}
                    </p>
                  </div>
                </div>
                <dl className="grid flex-1 gap-4 sm:grid-cols-3">
                  <div>
                    <dt className="text-xs text-muted-foreground">Role</dt>
                    <dd className="mt-1 text-sm font-medium text-foreground">
                      {manager.role}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">Account status</dt>
                    <dd className="mt-1">
                      <AccountStatus active={manager.active} />
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">Joined</dt>
                    <dd className="mt-1 text-sm font-medium text-foreground">
                      {formatJoinedDate(manager.createdAt)}
                    </dd>
                  </div>
                </dl>
              </div>
            ) : null}
          </Dialog.Popup>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export default function AdminManagers() {
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [busyManagerId, setBusyManagerId] = useState(null);
  const [confirmation, setConfirmation] = useState(null);
  const [selectedManagerId, setSelectedManagerId] = useState(null);
  const [detailState, setDetailState] = useState({
    key: null,
    manager: null,
    error: "",
  });
  const [requestState, setRequestState] = useState({
    key: null,
    result: null,
    error: "",
  });
  const requestKey = `${page}:${search}:${status}:${reloadKey}`;

  useEffect(() => {
    const controller = new AbortController();
    const query = new URLSearchParams({
      page: String(page),
      limit: String(PAGE_SIZE),
      role: "catering-manager",
    });
    if (search) query.set("search", search);
    if (status) query.set("status", status);

    apiRequest(`/users?${query.toString()}`, {
      authenticated: true,
      signal: controller.signal,
    })
      .then((result) => {
        if (!isManagerPage(result)) {
          throw new Error("The CaterPro API returned invalid manager data.");
        }
        setRequestState({ key: requestKey, result, error: "" });
      })
      .catch((requestError) => {
        if (!controller.signal.aborted) {
          setRequestState({
            key: requestKey,
            result: null,
            error: requestError.message || "Unable to load catering managers.",
          });
        }
      });

    return () => controller.abort();
  }, [page, search, status, reloadKey, requestKey]);

  useEffect(() => {
    if (!selectedManagerId) return undefined;
    const controller = new AbortController();

    apiRequest(`/users/${encodeURIComponent(selectedManagerId)}`, {
      authenticated: true,
      signal: controller.signal,
    })
      .then((manager) => {
        if (!isManagerRecord(manager)) {
          throw new Error("The CaterPro API returned invalid manager details.");
        }
        setDetailState({ key: selectedManagerId, manager, error: "" });
      })
      .catch((requestError) => {
        if (!controller.signal.aborted) {
          setDetailState({
            key: selectedManagerId,
            manager: null,
            error: requestError.message || "Unable to load manager details.",
          });
        }
      });

    return () => controller.abort();
  }, [selectedManagerId]);

  const isCurrentRequest = requestState.key === requestKey;
  const loading = !isCurrentRequest;
  const result = isCurrentRequest ? requestState.result : null;
  const error = isCurrentRequest ? requestState.error : "";
  const managers = result?.items || [];
  const pagination = result?.pagination;

  function applyFilters(event) {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
    setSelectedManagerId(null);
  }

  function changeStatusFilter(value) {
    setPage(1);
    setStatus(value);
    setSelectedManagerId(null);
  }

  function showManagerDetails(manager) {
    if (manager.id === selectedManagerId) {
      setSelectedManagerId(null);
      return;
    }
    setDetailState({ key: manager.id, manager: null, error: "" });
    setSelectedManagerId(manager.id);
  }

  function requestStatusChange(manager) {
    setConfirmation({ manager, active: !manager.active });
  }

  async function confirmStatusChange() {
    if (!confirmation) return;
    const { manager, active } = confirmation;
    setBusyManagerId(manager.id);

    try {
      const updatedManager = await apiRequest(
        `/users/${encodeURIComponent(manager.id)}/status`,
        {
          method: "PATCH",
          body: { active },
          authenticated: true,
        },
      );
      if (!isManagerRecord(updatedManager)) {
        throw new Error("The CaterPro API returned invalid manager data.");
      }

      setDetailState((current) => (
        current.key === manager.id
          ? { key: manager.id, manager: updatedManager, error: "" }
          : current
      ));
      setConfirmation(null);
      setPage(1);
      setReloadKey((key) => key + 1);
      toast.success(
        `${updatedManager.name || updatedManager.email || "Manager"} was ${
          active ? "activated" : "deactivated"
        }.`,
      );
    } catch (requestError) {
      toast.error(requestError.message || "The manager status could not be updated.");
    } finally {
      setBusyManagerId(null);
    }
  }

  return (
    <div className="space-y-7">
      <header>
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-primary">
          Administrator
        </p>
        <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          Catering Managers
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-base">
          Find manager accounts, review their details, and manage account access.
        </p>
      </header>

      <ManagerApplications onApproved={() => setReloadKey((key) => key + 1)} />

      <section className="overflow-hidden rounded-3xl border border-border/80 bg-card shadow-sm">
        <div className="flex flex-col gap-4 border-b border-border/70 p-5 sm:flex-row sm:items-end sm:justify-between sm:px-6">
          <div>
            <h2 className="font-semibold text-foreground">Manager accounts</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {pagination ? `${pagination.totalCount} managers` : "Search and filter accounts"}
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <form
              onSubmit={applyFilters}
              className="grid gap-3 sm:grid-cols-[minmax(14rem,1fr)_10rem_auto]"
            >
              <label className="relative block">
                <span className="sr-only">Search managers by name or email</span>
                <Search
                  size={16}
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                />
                <input
                  type="search"
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  placeholder="Search managers"
                  className="min-h-10 w-full rounded-xl border border-border bg-background pl-9 pr-3 text-sm text-foreground outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring/50"
                />
              </label>
              <label>
                <span className="sr-only">Filter by account status</span>
                <select
                  value={status}
                  onChange={(event) => changeStatusFilter(event.target.value)}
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
            <Button
              type="button"
              variant="outline"
              onClick={() => setReloadKey((key) => key + 1)}
              disabled={loading}
              className="min-h-10 gap-2"
            >
              <RefreshCw size={15} aria-hidden="true" />
              Refresh
            </Button>
          </div>
        </div>

        {error ? (
          <div
            role="alert"
            className="flex flex-col gap-3 px-5 py-8 text-sm text-destructive sm:flex-row sm:items-center sm:justify-between sm:px-6"
          >
            <p>Managers could not be loaded: {error}</p>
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
              <table className="w-full min-w-[900px] text-left text-sm">
                <thead className="bg-muted/50 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <th scope="col" className="px-5 py-3">Manager</th>
                    <th scope="col" className="px-5 py-3">Email</th>
                    <th scope="col" className="px-5 py-3">Joined</th>
                    <th scope="col" className="px-5 py-3">Status</th>
                    <th scope="col" className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody aria-busy={loading}>
                  <ManagerTable
                    managers={managers}
                    loading={loading}
                    busyManagerId={busyManagerId}
                    onDetails={showManagerDetails}
                    onStatusChange={requestStatusChange}
                  />
                </tbody>
              </table>
            </div>
            <ManagerCards
              managers={managers}
              loading={loading}
              busyManagerId={busyManagerId}
              onDetails={showManagerDetails}
              onStatusChange={requestStatusChange}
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

      <ManagerDetails
        managerId={selectedManagerId}
        state={detailState}
        onClose={() => setSelectedManagerId(null)}
      />

      <ConfirmDialog
        open={Boolean(confirmation)}
        title={confirmation?.active ? "Activate manager account?" : "Deactivate manager account?"}
        description={
          confirmation
            ? `${confirmation.manager.name || confirmation.manager.email || "This manager"} will ${
                confirmation.active
                  ? "be able to access CaterPro again."
                  : "no longer be able to access protected CaterPro services until reactivated."
              }`
            : ""
        }
        confirmLabel={confirmation?.active ? "Activate account" : "Deactivate account"}
        cancelLabel="Cancel"
        pendingLabel="Saving…"
        destructive={confirmation ? !confirmation.active : false}
        pending={Boolean(confirmation && busyManagerId === confirmation.manager.id)}
        onOpenChange={(open) => {
          if (!open) setConfirmation(null);
        }}
        onConfirm={confirmStatusChange}
      />
    </div>
  );
}
