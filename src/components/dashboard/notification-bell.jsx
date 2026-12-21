"use client";

import { useEffect, useRef, useState } from "react";
import { Bell, Check, CheckCheck, LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import { apiRequest } from "@/lib/api-client";
import { Button } from "@/components/ui/button";

const unreadCountPath = "/notifications/unread-count";

function notificationDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? ""
    : new Intl.DateTimeFormat(undefined, {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(date);
}

export default function NotificationBell({ role }) {
  const [unreadCount, setUnreadCount] = useState(0);
  const [countError, setCountError] = useState(false);
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [listError, setListError] = useState("");
  const [pendingId, setPendingId] = useState("");
  const [markAllPending, setMarkAllPending] = useState(false);
  const panelRef = useRef(null);

  useEffect(() => {
    let active = true;
    let inFlight = false;
    let controller;

    async function refreshUnreadCount() {
      if (inFlight) return;
      inFlight = true;
      controller = new AbortController();
      try {
        const result = await apiRequest(unreadCountPath, {
          authenticated: true,
          signal: controller.signal,
        });
        if (active) {
          setUnreadCount(result.unreadCount);
          setCountError(false);
        }
      } catch (error) {
        if (active && error?.name !== "AbortError") setCountError(true);
      } finally {
        inFlight = false;
      }
    }

    void refreshUnreadCount();
    const intervalId = window.setInterval(refreshUnreadCount, 30_000);
    return () => {
      active = false;
      window.clearInterval(intervalId);
      controller?.abort();
    };
  }, [role]);

  useEffect(() => {
    if (!open) return undefined;

    function closeOnEscape(event) {
      if (event.key === "Escape") setOpen(false);
    }

    function closeOnOutsideClick(event) {
      if (panelRef.current && !panelRef.current.contains(event.target)) {
        setOpen(false);
      }
    }

    window.addEventListener("keydown", closeOnEscape);
    window.addEventListener("pointerdown", closeOnOutsideClick);
    return () => {
      window.removeEventListener("keydown", closeOnEscape);
      window.removeEventListener("pointerdown", closeOnOutsideClick);
    };
  }, [open]);

  async function loadNotifications() {
    setLoading(true);
    setListError("");
    try {
      const result = await apiRequest("/notifications?page=1&limit=20", {
        authenticated: true,
      });
      setNotifications(Array.isArray(result.items) ? result.items : []);
    } catch (error) {
      setListError(
        error instanceof Error ? error.message : "Unable to load notifications.",
      );
    } finally {
      setLoading(false);
    }
  }

  async function toggleNotifications() {
    const nextOpen = !open;
    setOpen(nextOpen);
    if (nextOpen) await loadNotifications();
  }

  async function markAsRead(notification) {
    if (notification.isRead || pendingId) return;
    setPendingId(String(notification._id));
    try {
      await apiRequest(`/notifications/${notification._id}/read`, {
        method: "PATCH",
        authenticated: true,
      });
      setNotifications((items) => items.map((item) => (
        item._id === notification._id
          ? { ...item, isRead: true }
          : item
      )));
      setUnreadCount((count) => Math.max(0, count - 1));
      toast.success("Notification marked as read.");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not update notification.",
      );
    } finally {
      setPendingId("");
    }
  }

  async function markAllAsRead() {
    if (markAllPending || unreadCount === 0) return;
    setMarkAllPending(true);
    try {
      await apiRequest("/notifications/read-all", {
        method: "PATCH",
        authenticated: true,
      });
      setNotifications((items) => items.map((item) => ({ ...item, isRead: true })));
      setUnreadCount(0);
      toast.success("All notifications marked as read.");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not update notifications.",
      );
    } finally {
      setMarkAllPending(false);
    }
  }

  return (
    <div className="relative" ref={panelRef}>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label={unreadCount > 0
          ? `Notifications, ${unreadCount} unread`
          : "Notifications"}
        aria-expanded={open}
        aria-controls="notification-panel"
        onClick={toggleNotifications}
        className="relative"
      >
        <Bell size={18} aria-hidden="true" />
        {unreadCount > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex min-h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-semibold leading-none text-destructive-foreground">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </Button>

      {open && (
        <section
          id="notification-panel"
          aria-label="Notifications"
          className="absolute right-0 top-full z-50 mt-2 flex max-h-[min(34rem,calc(100vh-6rem))] w-[min(24rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-border bg-popover text-popover-foreground shadow-xl"
        >
          <header className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
            <div>
              <h2 className="text-sm font-semibold">Notifications</h2>
              <p className="text-xs text-muted-foreground">
                {unreadCount} unread
              </p>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={markAllAsRead}
              disabled={markAllPending || unreadCount === 0}
              className="h-8 gap-1.5 px-2 text-xs"
            >
              {markAllPending ? (
                <LoaderCircle size={14} className="animate-spin" aria-hidden="true" />
              ) : (
                <CheckCheck size={14} aria-hidden="true" />
              )}
              Mark all read
            </Button>
          </header>

          {countError && (
            <p role="status" className="border-b border-border px-4 py-2 text-xs text-destructive">
              Unread count could not be refreshed.
            </p>
          )}

          <div className="overflow-y-auto">
            {loading ? (
              <div className="flex items-center justify-center gap-2 px-4 py-10 text-sm text-muted-foreground">
                <LoaderCircle size={16} className="animate-spin" aria-hidden="true" />
                Loading notifications...
              </div>
            ) : listError ? (
              <div className="px-4 py-8 text-center">
                <p role="alert" className="text-sm text-destructive">{listError}</p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={loadNotifications}
                  className="mt-3"
                >
                  Try again
                </Button>
              </div>
            ) : notifications.length === 0 ? (
              <p className="px-4 py-10 text-center text-sm text-muted-foreground">
                You&apos;re all caught up. New updates will appear here.
              </p>
            ) : (
              <ul className="divide-y divide-border">
                {notifications.map((notification) => (
                  <li
                    key={notification._id}
                    className={`flex items-start gap-3 px-4 py-3 ${
                      notification.isRead ? "" : "bg-primary/[0.04]"
                    }`}
                  >
                    <span
                      className={`mt-1.5 size-2 shrink-0 rounded-full ${
                        notification.isRead ? "bg-transparent" : "bg-primary"
                      }`}
                      aria-hidden="true"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm leading-5">{notification.message}</p>
                      <time
                        dateTime={notification.createdAt}
                        className="mt-1 block text-xs text-muted-foreground"
                      >
                        {notificationDate(notification.createdAt)}
                      </time>
                    </div>
                    {!notification.isRead && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label="Mark notification as read"
                        title="Mark as read"
                        disabled={pendingId === String(notification._id)}
                        onClick={() => markAsRead(notification)}
                      >
                        {pendingId === String(notification._id) ? (
                          <LoaderCircle size={15} className="animate-spin" aria-hidden="true" />
                        ) : (
                          <Check size={15} aria-hidden="true" />
                        )}
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
