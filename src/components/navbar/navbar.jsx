"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ChevronDown,
  LogOut,
  Menu,
  Moon,
  Sun,
  UserRound,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { authClient } from "@/lib/auth-client";
import { getRoleDashboardPath } from "@/lib/auth-utils";

const links = [
  { label: "Home", href: "/" },
  { label: "Catering Services", href: "/packages" },
  { label: "About Us", href: "/about" },
  { label: "Contact", href: "/contact" },
];

function BrandMark() {
  return (
    <span className="flex size-10 items-center justify-center rounded-full bg-primary text-primary-foreground">
      <svg
        aria-hidden="true"
        viewBox="0 0 32 32"
        fill="none"
        className="size-6"
      >
        <path
          d="M16 26V13m0 7c-5.7 0-9-3.1-9-8.5C12.8 11.5 16 14.5 16 20Zm0-3c0-5.1 3.2-8.1 9-8.5 0 5.4-3.3 8.5-9 8.5Z"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M11 26h10"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
}

function ProfileAvatar({ image, size = "size-7" }) {
  const [imageFailed, setImageFailed] = useState(false);

  return (
    <span
      className={`flex ${size} shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary/10 text-primary`}
    >
      {image && !imageFailed ? (
        // Profile photos can come from OAuth providers, so load them in the browser without a remote image allowlist.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={image}
          alt=""
          onError={() => setImageFailed(true)}
          className="size-full object-cover"
        />
      ) : (
        <UserRound size={15} aria-hidden="true" />
      )}
    </span>
  );
}

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [logoutPending, setLogoutPending] = useState(false);
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const user = session?.user || null;
  const isAuthenticated = Boolean(user);
  const dashboardPath = getRoleDashboardPath(user?.role);

  useEffect(() => {
    const storedTheme = window.localStorage.getItem("caterpro-theme");
    const prefersDark = window.matchMedia(
      "(prefers-color-scheme: dark)",
    ).matches;
    const nextTheme = storedTheme || (prefersDark ? "dark" : "light");

    document.documentElement.classList.toggle("dark", nextTheme === "dark");
  }, []);

  function toggleTheme() {
    const nextTheme = document.documentElement.classList.contains("dark")
      ? "light"
      : "dark";
    document.documentElement.classList.toggle("dark", nextTheme === "dark");
    window.localStorage.setItem("caterpro-theme", nextTheme);
  }

  function closeMenus() {
    setMobileOpen(false);
    setProfileOpen(false);
  }

  async function handleLogout() {
    if (logoutPending) {
      return;
    }
    setLogoutPending(true);
    try {
      const { error } = await authClient.signOut();
      if (error) {
        toast.error(error.message || "We couldn't sign you out. Please try again.");
        return;
      }

      closeMenus();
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
    }
  }

  return (
    <header className="sticky top-0 z-50 border-b border-border/70 bg-background/95 shadow-[0_3px_18px_rgba(29,48,36,0.06)] backdrop-blur-md">
      <nav
        aria-label="Main navigation"
        className="mx-auto flex h-[76px] max-w-[1440px] items-center justify-between px-5 sm:px-8 lg:px-12"
      >
        <Link
          href="/"
          onClick={closeMenus}
          className="flex shrink-0 items-center gap-3"
          aria-label="CaterPro home"
        >
          <BrandMark />
          <span className="text-[21px] font-semibold tracking-[-0.06em] text-foreground">
            Cater<span className="font-normal">Pro</span>
            <span className="ml-1 align-top text-[10px] font-semibold tracking-[0.12em] text-amber-700 dark:text-amber-300">
              ®
            </span>
          </span>
        </Link>

        <div className="hidden items-center gap-8 lg:flex">
          {links.map((link) => (
            <Link
              key={link.label}
              href={link.href}
              className="text-[13px] font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              {link.label}
            </Link>
          ))}
        </div>

        <div className="hidden items-center gap-3 lg:flex">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle dark mode"
            className="flex size-10 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <Sun aria-hidden="true" size={18} className="hidden dark:block" />
            <Moon aria-hidden="true" size={18} className="block dark:hidden" />
          </button>
          {isPending ? (
            <div
              role="status"
              aria-label="Loading account"
              aria-busy="true"
              className="h-10 w-36 animate-pulse rounded-full bg-muted"
            />
          ) : isAuthenticated ? (
            <div className="relative">
              <button
                type="button"
                aria-expanded={profileOpen}
                aria-haspopup="menu"
                onClick={() => setProfileOpen(!profileOpen)}
                className="flex items-center gap-2 rounded-full border border-border px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted"
              >
                <ProfileAvatar
                  key={user?.image || "profile-avatar"}
                  image={user?.image}
                />
                <span className="max-w-32 truncate">{user?.name || "Your account"}</span>
                <ChevronDown size={15} aria-hidden="true" />
              </button>
              {profileOpen && (
                <div
                  role="menu"
                  className="absolute right-0 top-full mt-2 w-48 rounded-xl border border-border bg-card p-1.5 shadow-xl"
                >
                  <Link
                    href={dashboardPath}
                    role="menuitem"
                    onClick={closeMenus}
                    className="block rounded-lg px-3 py-2.5 text-sm text-card-foreground hover:bg-muted"
                  >
                    Dashboard
                  </Link>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleLogout}
                    disabled={logoutPending}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm text-card-foreground hover:bg-muted disabled:opacity-60"
                  >
                    <LogOut size={15} aria-hidden="true" />
                    {logoutPending ? "Signing out..." : "Logout"}
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              <Link
                href="/login"
                className="rounded-full px-4 py-2.5 text-[13px] font-semibold text-foreground transition-colors hover:bg-muted"
              >
                Log in
              </Link>
              <Link
                href="/register"
                className="rounded-full bg-primary px-5 py-2.5 text-[13px] font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
              >
                Register
              </Link>
            </>
          )}
        </div>

        <div className="flex items-center gap-1 lg:hidden">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle dark mode"
            className="flex size-10 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <Sun aria-hidden="true" size={18} className="hidden dark:block" />
            <Moon aria-hidden="true" size={18} className="block dark:hidden" />
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation"
            className="flex size-10 items-center justify-center rounded-full text-foreground transition-colors hover:bg-muted"
          >
            {mobileOpen ? (
              <X aria-hidden="true" size={21} />
            ) : (
              <Menu aria-hidden="true" size={21} />
            )}
          </button>
        </div>
      </nav>

      {mobileOpen && (
        <div
          id="mobile-navigation"
          className="border-t border-border bg-background px-5 pb-5 pt-3 lg:hidden"
        >
          <div className="mx-auto flex max-w-[1440px] flex-col">
            {links.map((link) => (
              <Link
                key={link.label}
                href={link.href}
                onClick={closeMenus}
                className="border-b border-border/70 py-3.5 text-sm font-medium text-foreground"
              >
                {link.label}
              </Link>
            ))}
            {isPending ? (
              <div
                role="status"
                aria-label="Loading account"
                aria-busy="true"
                className="mt-4 h-20 animate-pulse rounded-xl bg-muted"
              />
            ) : isAuthenticated ? (
              <>
                <div className="flex items-center gap-3 border-b border-border/70 py-4">
                  <ProfileAvatar
                    key={user?.image || "profile-avatar"}
                    image={user?.image}
                    size="size-9"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-foreground">
                      {user?.name || "Your account"}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {user?.email}
                    </p>
                  </div>
                </div>
                <Link
                  href={dashboardPath}
                  onClick={closeMenus}
                  className="py-3.5 text-sm font-medium text-foreground"
                >
                  Dashboard
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={logoutPending}
                  className="py-3 text-left text-sm font-medium text-foreground disabled:opacity-60"
                >
                  {logoutPending ? "Signing out..." : "Logout"}
                </button>
              </>
            ) : (
              <div className="flex gap-3 pt-4">
                <Link
                  href="/login"
                  onClick={closeMenus}
                  className="flex-1 rounded-full border border-border px-4 py-3 text-center text-sm font-semibold text-foreground"
                >
                  Log in
                </Link>
                <Link
                  href="/register"
                  onClick={closeMenus}
                  className="flex-1 rounded-full bg-primary px-4 py-3 text-center text-sm font-semibold text-primary-foreground"
                >
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
