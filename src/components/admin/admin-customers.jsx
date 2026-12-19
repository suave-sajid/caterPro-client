"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { apiRequest } from "@/lib/api-client";
import { authClient } from "@/lib/auth-client";
import ConfirmDialog from "@/components/ui/confirm-dialog";

const PAGE_SIZE = 20;

function formatJoinedDate(value) {
  if (!value) return "—";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
  }).format(date);
}

function editableRole(role) {
  const normalizedRole =
    typeof role === "string" ? role.toLowerCase().replace(/[\s_-]+/g, "") : "";

  if (normalizedRole === "customer") return "Customer";
  if (normalizedRole === "manager" || normalizedRole === "cateringmanager") {
    return "Catering Manager";
  }
  return null;
}

function isAdminRole(role) {
  return typeof role === "string" && role.toLowerCase() === "admin";
}

function CustomerRows({
  users,
  loading,
  busyUserId,
  currentUserId,
  onRoleChange,
  onBanToggle,
}) {
  if (loading) {
    return Array.from({ length: 5 }, (_, index) => (
      <tr key={index} aria-hidden="true">
        <td colSpan={6} className="px-5 py-4">
          <div className="h-5 animate-pulse rounded bg-muted" />
        </td>
      </tr>
    ));
  }

  if (users.length === 0) {
    return (
      <tr>
        <td colSpan={6} className="px-5 py-12 text-center text-sm text-muted-foreground">
          No users found.
        </td>
      </tr>
    );
  }

  return users.map((user) => {
    const role = editableRole(user.role);
    const canManage = Boolean(role) && !isAdminRole(user.role);
    const isBusy = busyUserId === user.id;

    return (
      <tr key={user.id} className="border-t border-border/70">
        <td className="px-5 py-4 font-medium text-foreground">
          {user.name || "Name not provided"}
        </td>
        <td className="px-5 py-4 text-muted-foreground">{user.email || "—"}</td>
        <td className="px-5 py-4 text-muted-foreground">
          {canManage ? (
            <select
              aria-label={`Role for ${user.name || user.email || "user"}`}
              value={role}
              onChange={(event) => onRoleChange(user, event.target.value)}
              disabled={isBusy}
              className="min-h-10 rounded-lg border border-border bg-background px-3 text-sm text-foreground disabled:opacity-60"
            >
              <option value="Customer">Customer</option>
              <option value="Catering Manager">Catering Manager</option>
            </select>
          ) : (
            user.role || "—"
          )}
        </td>
        <td className="px-5 py-4 text-muted-foreground">
          {formatJoinedDate(user.createdAt)}
        </td>
        <td className="px-5 py-4">
          <span className={user.banned ? "font-medium text-destructive" : "text-muted-foreground"}>
            {user.banned ? "Blocked" : "Active"}
          </span>
        </td>
        <td className="px-5 py-4 text-right">
          {canManage ? (
            <button
              type="button"
              onClick={() => onBanToggle(user)}
              disabled={isBusy || user.id === currentUserId}
              className="min-h-10 rounded-lg border border-border px-3 text-sm font-medium text-foreground transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isBusy ? "Saving…" : user.banned ? "Unblock" : "Block"}
            </button>
          ) : (
            <span className="text-muted-foreground">—</span>
          )}
        </td>
      </tr>
    );
  });
}

export default function AdminCustomers() {
  const { data: session } = authClient.useSession();
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);
  const [busyUserId, setBusyUserId] = useState(null);
  const [confirmation, setConfirmation] = useState(null);
  const [requestState, setRequestState] = useState({
    key: null,
    result: null,
    error: "",
  });
  const requestKey = `${page}:${reloadKey}`;

  useEffect(() => {
    const controller = new AbortController();
    apiRequest(`/users?page=${page}&limit=${PAGE_SIZE}`, {
      authenticated: true,
      signal: controller.signal,
    })
      .then((result) => {
        setRequestState({ key: requestKey, result, error: "" });
      })
      .catch((requestError) => {
        if (!controller.signal.aborted) {
          setRequestState({
            key: requestKey,
            result: null,
            error: requestError.message,
          });
        }
      });

    return () => controller.abort();
  }, [page, reloadKey, requestKey]);

  const isCurrentRequest = requestState.key === requestKey;
  const loading = !isCurrentRequest;
  const result = isCurrentRequest ? requestState.result : null;
  const error = isCurrentRequest ? requestState.error : "";
  const users = result?.items || [];
  const pagination = result?.pagination;

  function updateUser(userId, changes) {
    setRequestState((current) => {
      if (current.key !== requestKey || !current.result) return current;
      return {
        ...current,
        result: {
          ...current.result,
          items: current.result.items.map((user) =>
            user.id === userId ? { ...user, ...changes } : user,
          ),
        },
      };
    });
  }

  function requestRoleChange(user, nextRole) {
    const currentRole = editableRole(user.role);
    if (!currentRole || currentRole === nextRole) return;
    setConfirmation({ type: "role", user, nextRole });
  }

  function requestAccessChange(user) {
    setConfirmation({ type: user.banned ? "unblock" : "block", user });
  }

  async function confirmAction() {
    if (!confirmation) return;
    const { type, user, nextRole } = confirmation;
    setBusyUserId(user.id);
    try {
      if (type === "role") {
        const { error: requestError } = await authClient.admin.setRole({
          userId: user.id,
          role: nextRole,
        });
        if (requestError) throw new Error(requestError.message);

        updateUser(user.id, { role: nextRole });
        toast.success(`${user.name || user.email}'s role was updated.`);
      } else if (type === "block") {
        const { error: requestError } = await authClient.admin.banUser({
          userId: user.id,
        });
        if (requestError) throw new Error(requestError.message);

        updateUser(user.id, { banned: true });
        toast.success(`${user.name || user.email} was blocked and signed out.`);
      } else {
        const { error: requestError } = await authClient.admin.unbanUser({
          userId: user.id,
        });
        if (requestError) throw new Error(requestError.message);

        updateUser(user.id, { banned: false });
        toast.success(`${user.name || user.email} was unblocked.`);
      }

      setConfirmation(null);
    } catch (requestError) {
      toast.error(requestError.message || "The user update could not be completed.");
    } finally {
      setBusyUserId(null);
    }
  }

  return (
    <div className="space-y-7">
      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-primary">
          Administrator
        </p>
        <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          Customers
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-base">
          View accounts, change customer and manager roles, or block and unblock access.
        </p>
      </div>

      <section className="overflow-hidden rounded-3xl border border-border/80 bg-card shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 p-5 sm:px-6">
          <div>
            <h2 className="font-semibold text-foreground">User accounts</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {pagination ? `${pagination.totalCount} users` : " "}
            </p>
          </div>
          {error && (
            <button
              type="button"
              onClick={() => setReloadKey((key) => key + 1)}
              className="min-h-10 rounded-xl border border-border px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted"
            >
              Retry
            </button>
          )}
        </div>

        {error ? (
          <div role="alert" className="border-t border-border px-5 py-8 text-sm text-destructive sm:px-6">
            Users could not be loaded: {error}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[920px] text-left text-sm">
              <thead className="bg-muted/50 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th scope="col" className="px-5 py-3">Name</th>
                  <th scope="col" className="px-5 py-3">Email</th>
                  <th scope="col" className="px-5 py-3">Role</th>
                  <th scope="col" className="px-5 py-3">Joined</th>
                  <th scope="col" className="px-5 py-3">Access</th>
                  <th scope="col" className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody aria-busy={loading}>
                <CustomerRows
                  users={users}
                  loading={loading}
                  busyUserId={busyUserId}
                  currentUserId={session?.user?.id}
                  onRoleChange={requestRoleChange}
                  onBanToggle={requestAccessChange}
                />
              </tbody>
            </table>
          </div>
        )}

        {!error && pagination && pagination.totalPages > 0 && (
          <div className="flex items-center justify-between gap-4 border-t border-border px-5 py-4 sm:px-6">
            <p className="text-sm text-muted-foreground">
              Page {pagination.currentPage} of {pagination.totalPages}
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                disabled={loading || page <= 1}
                className="min-h-10 rounded-xl border border-border px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
              >
                Previous
              </button>
              <button
                type="button"
                onClick={() => setPage((current) => current + 1)}
                disabled={loading || page >= pagination.totalPages}
                className="min-h-10 rounded-xl border border-border px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </section>
      <ConfirmDialog
        open={Boolean(confirmation)}
        title={
          confirmation?.type === "role"
            ? "Change user role?"
            : confirmation?.type === "block"
              ? "Block user?"
              : "Unblock user?"
        }
        description={
          confirmation?.type === "role"
            ? `Change ${confirmation.user.name || confirmation.user.email}'s role from ${editableRole(confirmation.user.role)} to ${confirmation.nextRole}?`
            : confirmation?.type === "block"
              ? `Block ${confirmation?.user.name || confirmation?.user.email}? Their active sessions will be revoked.`
              : `Unblock ${confirmation?.user.name || confirmation?.user.email}? They will be able to sign in again.`
        }
        confirmLabel={
          confirmation?.type === "role"
            ? "Update role"
            : confirmation?.type === "block"
              ? "Block user"
              : "Unblock user"
        }
        cancelLabel="Cancel"
        pendingLabel="Saving…"
        destructive={confirmation?.type === "block"}
        pending={Boolean(confirmation && busyUserId === confirmation.user.id)}
        onOpenChange={(open) => {
          if (!open) setConfirmation(null);
        }}
        onConfirm={confirmAction}
      />
    </div>
  );
}
