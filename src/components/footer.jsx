"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Mail, Phone, X } from "lucide-react";

const quickLinks = [
  { label: "Home", href: "/" },
  { label: "Catering Services" },
  { label: "About Us" },
  { label: "Contact" },
];

function BrandMark() {
  return (
    <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-amber-300 text-emerald-950">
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

export default function Footer() {
  const [newsletterMessage, setNewsletterMessage] = useState("");

  function handleNewsletterSubmit(event) {
    event.preventDefault();
    const form = event.currentTarget;

    if (!form.reportValidity()) return;

    setNewsletterMessage(
      "Email format checked. Newsletter sign-up is not connected yet.",
    );
    form.reset();
  }

  return (
    <footer className="bg-emerald-950 text-[#f7f2e7]">
      <div className="mx-auto max-w-[1440px] px-5 pb-9 pt-14 sm:px-8 sm:pt-16 lg:px-12 lg:pt-20">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.15fr_0.8fr_1fr_1.2fr] lg:gap-12">
          <div>
            <Link
              href="/"
              aria-label="CaterPro home"
              className="inline-flex items-center gap-3 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-200"
            >
              <BrandMark />
              <span className="text-[21px] font-semibold tracking-[-0.06em]">
                Cater<span className="font-normal">Pro</span>
                <span className="ml-1 align-top text-[10px] font-semibold tracking-[0.12em] text-amber-300">
                  ®
                </span>
              </span>
            </Link>
            <p className="mt-4 max-w-xs text-sm leading-6 text-white/65">
              A thoughtful way to discover catering for celebrations,
              gatherings, and the moments that bring us together.
            </p>
          </div>

          <nav aria-label="Footer quick links">
            <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-amber-200">
              Quick Links
            </h2>
            <ul className="mt-4 space-y-3">
              {quickLinks.map(({ label, href }) => (
                <li key={label}>
                  {href ? (
                    <Link
                      href={href}
                      className="text-sm text-white/70 transition-colors hover:text-amber-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-200"
                    >
                      {label}
                    </Link>
                  ) : (
                    <span
                      aria-disabled="true"
                      title="This page is not available yet"
                      className="cursor-not-allowed text-sm text-white/40"
                    >
                      {label}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </nav>

          <address className="not-italic">
            <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-amber-200">
              Contact Information
            </h2>
            <div className="mt-4 space-y-4 text-sm">
              <p className="flex items-start gap-3 text-white/70">
                <Mail
                  size={16}
                  aria-hidden="true"
                  className="mt-0.5 shrink-0 text-amber-200"
                />
                <span>
                  <span className="block text-white/45">Email</span>
                  Not provided
                </span>
              </p>
              <p className="flex items-start gap-3 text-white/70">
                <Phone
                  size={16}
                  aria-hidden="true"
                  className="mt-0.5 shrink-0 text-amber-200"
                />
                <span>
                  <span className="block text-white/45">Phone</span>
                  Not provided
                </span>
              </p>
              <div>
                <p className="mb-2 text-white/45">Social media</p>
                <div className="flex items-center gap-3">
                  <span
                    aria-label="X profile not provided"
                    title="X profile not provided"
                    className="flex size-9 items-center justify-center rounded-full border border-white/20 text-white/45"
                  >
                    <X size={17} aria-hidden="true" />
                  </span>
                  <span className="text-xs text-white/45">
                    Profile not provided
                  </span>
                </div>
              </div>
            </div>
          </address>

          <div>
            <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-amber-200">
              Newsletter
            </h2>
            <p className="mt-4 text-sm leading-6 text-white/65">
              Get a little inspiration for your next gathering.
            </p>
            <form
              onSubmit={handleNewsletterSubmit}
              className="mt-4 flex flex-col gap-2 sm:flex-row"
            >
              <label className="sr-only" htmlFor="footer-newsletter-email">
                Email address
              </label>
              <input
                id="footer-newsletter-email"
                name="email"
                type="email"
                required
                autoComplete="email"
                placeholder="Your email address"
                onChange={() => setNewsletterMessage("")}
                className="min-h-11 min-w-0 flex-1 rounded-full border border-white/20 bg-white/5 px-4 text-sm text-white placeholder:text-white/40 focus:border-amber-200 focus:outline-none focus:ring-2 focus:ring-amber-200/30"
              />
              <button
                type="submit"
                className="group inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-amber-300 px-5 text-sm font-semibold text-emerald-950 transition-colors hover:bg-amber-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200"
              >
                Subscribe
                <ArrowRight
                  size={15}
                  aria-hidden="true"
                  className="transition-transform group-hover:translate-x-0.5"
                />
              </button>
            </form>
            <p
              aria-live="polite"
              className="mt-3 min-h-5 text-xs leading-5 text-amber-100/70"
            >
              {newsletterMessage
                || "Email validation only; subscriptions are not connected."}
            </p>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-white/15 pt-5 text-xs text-white/50 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} CaterPro. All rights reserved.</p>
          <p>Made for moments worth sharing.</p>
        </div>
      </div>
    </footer>
  );
}
