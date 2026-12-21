"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ChevronDown, ChevronRight, LogOut, Menu, Moon, Sun, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import { applyStoredTheme, toggleTheme } from "@/lib/theme";
import { dashboardRoles, roleIcons } from "./dashboard-config";
import NotificationBell from "./notification-bell";

function Brand() {
  return (
    <Link href="/" className="flex items-center gap-3" aria-label="CaterPro home">
      <span className="flex size-10 items-center justify-center rounded-full bg-primary text-primary-foreground">
        <svg aria-hidden="true" viewBox="0 0 32 32" fill="none" className="size-6">
          <path
            d="M16 26V13m0 7c-5.7 0-9-3.1-9-8.5C12.8 11.5 16 14.5 16 20Zm0-3c0-5.1 3.2-8.1 9-8.5 0 5.4-3.3 8.5-9 8.5Z"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M11 26h10" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      </span>
      <span className="text-xl font-semibold tracking-[-0.06em] text-foreground">
        Cater<span className="font-normal">Pro</span>
      </span>
    </Link>
  );
}

function UserAvatar({ user, size = "size-9" }) {
  const [imageFailed, setImageFailed] = useState(false);

  return (
    <span
      className={`flex ${size} shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary/10 text-sm font-semibold text-primary`}
      aria-hidden="true"
    >
      {user.image && !imageFailed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={user.image}
          alt=""
          onError={() => setImageFailed(true)}
          className="size-full object-cover"
        />
      ) : (
        user.name.slice(0, 1).toUpperCase()
      )}
    </span>
  );
}

function SidebarNavigation({
  role,
  user,
  pathname,
  onNavigate,
  onLogout,
  logoutPending,
}) {
  const roleDetails = dashboardRoles[role];
  const RoleIcon = roleIcons[role];

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="border-b border-border/70 px-5 py-5">
        <Brand />
        <div className="mt-5 flex items-center gap-2 rounded-xl bg-muted/70 px-3 py-2.5">
          <RoleIcon size={16} className="text-primary" aria-hidden="true" />
          <span className="text-xs font-semibold text-muted-foreground">
            {roleDetails.label} workspace
          </span>
        </div>
      </div>

      <nav aria-label="Dashboard navigation" className="flex-1 space-y-1 px-3 py-5">
        <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
          Workspace
        </p>
        {roleDetails.navigation.map(({ label, href, icon: Icon, external }) => {
          const isActive =
            pathname === href ||
            (href !== roleDetails.path && pathname.startsWith(`${href}/`));
          const linkClassName = `group flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors ${
            isActive
              ? "bg-primary text-primary-foreground shadow-sm"
              : "text-muted-foreground hover:bg-muted hover:text-foreground"
          }`;

          return (
            <Link
              key={href}
              href={href}
              target={external ? "_blank" : undefined}
              rel={external ? "noreferrer" : undefined}
              onClick={onNavigate}
              aria-current={isActive ? "page" : undefined}
              className={linkClassName}
            >
              <Icon size={18} aria-hidden="true" />
              <span>{label}</span>
              {isActive && <ChevronRight className="ml-auto" size={15} aria-hidden="true" />}
            </Link>
          );
        })}
        {(role === "admin" || role === "customer") && (
          <button
            type="button"
            onClick={onLogout}
            disabled={logoutPending}
            className="group flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-60"
          >
            <LogOut size={18} aria-hidden="true" />
            <span>{logoutPending ? "Signing out..." : "Logout"}</span>
          </button>
        )}
      </nav>

      <div className="border-t border-border/70 p-4">
        {role === "customer" ? (
          <div className="flex items-center gap-3 rounded-xl bg-muted/50 p-3">
            <UserAvatar user={user} size="size-10" />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-foreground">{user.name}</p>
              <p className="truncate text-xs text-muted-foreground">{user.email}</p>
            </div>
          </div>
        ) : (
          <p className="text-xs leading-5 text-muted-foreground">
            Thoughtful catering, made simple.
          </p>
        )}
      </div>
    </div>
  );
}

function Breadcrumbs({ role, pathname }) {
  const roleDetails = dashboardRoles[role];
  const activeItem = roleDetails.navigation.find(
    (item) => item.href === pathname
      || (item.href !== roleDetails.path && pathname.startsWith(`${item.href}/`)),
  );
  const currentLabel = activeItem?.label || "Dashboard";

  return (
    <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-2 text-sm">
      <Link
        href={roleDetails.path}
        className="shrink-0 text-muted-foreground transition-colors hover:text-foreground"
      >
        {roleDetails.label}
      </Link>
      <ChevronRight size={14} className="shrink-0 text-muted-foreground/70" aria-hidden="true" />
      <span aria-current="page" className="truncate font-medium text-foreground">
        {currentLabel}
      </span>
    </nav>
  );
}

function ProfileMenu({ user, role, onLogout, logoutPending }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    function closeOnEscape(event) {
      if (event.key === "Escape") setOpen(false);
    }

    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, []);

  return (
    <div className="relative">
      <Button
        type="button"
        variant="ghost"
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((value) => !value)}
        className="h-11 gap-2 rounded-full px-2.5"
      >
        <UserAvatar user={user} />
        <span className="hidden max-w-36 truncate text-sm font-medium text-foreground sm:block">
          {user.name}
        </span>
        <ChevronDown size={15} aria-hidden="true" />
      </Button>
      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full z-50 mt-2 w-60 rounded-2xl border border-border bg-popover p-2 text-popover-foreground shadow-xl"
        >
          <div className="border-b border-border px-3 py-2.5">
            <p className="truncate text-sm font-semibold">{user.name}</p>
            <p className="truncate text-xs text-muted-foreground">{user.email}</p>
            <p className="mt-1 text-[11px] font-medium text-primary">
              {dashboardRoles[role].label}
            </p>
          </div>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              onLogout();
            }}
            disabled={logoutPending}
            className="mt-1 flex min-h-10 w-full items-center gap-2 rounded-xl px-3 text-left text-sm text-foreground transition-colors hover:bg-muted disabled:opacity-60"
          >
            <LogOut size={16} aria-hidden="true" />
            {logoutPending ? "Signing out..." : "Sign out"}
          </button>
        </div>
      )}
    </div>
  );
}

export default function DashboardShell({ children, role, user }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [logoutPending, setLogoutPending] = useState(false);

  useEffect(() => {
    applyStoredTheme();
  }, []);

  async function handleLogout() {
    if (logoutPending) return;
    setLogoutPending(true);
    try {
      const { error } = await authClient.signOut();
      if (error) {
        toast.error(error.message || "We couldn't sign you out. Please try again.");
        return;
      }
      toast.success("You've been signed out.");
      router.replace("/");
      router.refresh();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "We couldn't sign you out. Please try again.",
      );
    } finally {
      setLogoutPending(false);
      setMobileSidebarOpen(false);
    }
  }

  return (
    <div className="min-h-screen bg-background lg:flex">
      <aside className="hidden w-64 shrink-0 border-r border-border/70 bg-card lg:fixed lg:inset-y-0 lg:flex">
        <SidebarNavigation
          role={role}
          user={user}
          pathname={pathname}
          onLogout={handleLogout}
          logoutPending={logoutPending}
        />
      </aside>

      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            type="button"
            aria-label="Close dashboard navigation"
            onClick={() => setMobileSidebarOpen(false)}
            className="absolute inset-0 bg-foreground/35 backdrop-blur-[2px]"
          />
          <aside
            id="dashboard-sidebar"
            className="relative z-10 flex h-full w-[min(19rem,88vw)] flex-col overflow-y-auto border-r border-border bg-card shadow-2xl"
          >
            <div className="flex justify-end px-3 pt-3">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Close dashboard navigation"
                onClick={() => setMobileSidebarOpen(false)}
              >
                <X size={19} aria-hidden="true" />
              </Button>
            </div>
            <SidebarNavigation
              role={role}
              user={user}
              pathname={pathname}
              onNavigate={() => setMobileSidebarOpen(false)}
              onLogout={handleLogout}
              logoutPending={logoutPending}
            />
          </aside>
        </div>
      )}

      <div className="min-w-0 flex-1 lg:ml-64">
        <header className="sticky top-0 z-30 flex h-[72px] items-center justify-between gap-3 border-b border-border/70 bg-background/90 px-4 backdrop-blur-md sm:px-7 lg:px-10">
          <div className="flex min-w-0 items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={mobileSidebarOpen ? "Close navigation" : "Open navigation"}
              aria-controls="dashboard-sidebar"
              aria-expanded={mobileSidebarOpen}
              onClick={() => setMobileSidebarOpen((value) => !value)}
              className="shrink-0 lg:hidden"
            >
              {mobileSidebarOpen ? (
                <X size={19} aria-hidden="true" />
              ) : (
                <Menu size={19} aria-hidden="true" />
              )}
            </Button>
            <Breadcrumbs role={role} pathname={pathname} />
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <NotificationBell role={role} />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Toggle dark mode"
              onClick={toggleTheme}
            >
              <Sun size={18} aria-hidden="true" className="hidden dark:block" />
              <Moon size={18} aria-hidden="true" className="block dark:hidden" />
            </Button>
            <ProfileMenu
              user={user}
              role={role}
              onLogout={handleLogout}
              logoutPending={logoutPending}
            />
          </div>
        </header>
        <main className="mx-auto w-full max-w-[1440px] px-4 py-8 sm:px-7 sm:py-10 lg:px-10">
          {children}
        </main>
      </div>
    </div>
  );
}
