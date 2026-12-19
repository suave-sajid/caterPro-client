"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ChevronDown,
  LogOut,
  Menu,
  Moon,
  Sun,
  UserRound,
  X,
} from "lucide-react";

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

export default function Navbar({
  isAuthenticated = false,
  user = null,
  onLogout,
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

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
          {isAuthenticated ? (
            <div className="relative">
              <button
                type="button"
                aria-expanded={profileOpen}
                aria-haspopup="menu"
                onClick={() => setProfileOpen(!profileOpen)}
                className="flex items-center gap-2 rounded-full border border-border px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted"
              >
                <span className="flex size-7 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <UserRound size={15} aria-hidden="true" />
                </span>
                <span>{user?.name || "Your account"}</span>
                <ChevronDown size={15} aria-hidden="true" />
              </button>
              {profileOpen && (
                <div
                  role="menu"
                  className="absolute right-0 top-full mt-2 w-48 rounded-xl border border-border bg-card p-1.5 shadow-xl"
                >
                  <Link
                    href="/dashboard"
                    role="menuitem"
                    onClick={closeMenus}
                    className="block rounded-lg px-3 py-2.5 text-sm text-card-foreground hover:bg-muted"
                  >
                    Dashboard
                  </Link>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={onLogout}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm text-card-foreground hover:bg-muted"
                  >
                    <LogOut size={15} aria-hidden="true" />
                    Logout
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
            {isAuthenticated ? (
              <>
                <Link
                  href="/dashboard"
                  onClick={closeMenus}
                  className="py-3.5 text-sm font-medium text-foreground"
                >
                  Dashboard
                </Link>
                <button
                  type="button"
                  onClick={onLogout}
                  className="py-3 text-left text-sm font-medium text-foreground"
                >
                  Logout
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
